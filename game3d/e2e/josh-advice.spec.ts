import {test,expect} from '@playwright/test';
import path from 'node:path';
import {ready,snapshot,approach,interact,go} from './flows/shop-prep.ts';

// Earned by the normal first-day replay, before any service preparation.
test.use({storageState:process.env.JOSH_REPLAY_SOURCE??path.resolve('test-results/morning-ready.json'),
  video:process.platform==='linux'||process.env.RECORD_VIDEO==='1'?{mode:'on',size:{width:960,height:540}}:'off'});
test.afterEach(async({page})=>{if(!page.isClosed())await page.goto('about:blank');});
test('Josh gives useful service advice face to face and remembers the choice after reload',async({page},info)=>{
  await page.goto('./?debug=1');await ready(page);await page.locator('#debug-panel').evaluate(e=>e.setAttribute('hidden',''));
  expect((await snapshot(page)).session.service).toBeNull();
  await go(page,'s',2,-3.8,false);
  await approach(page,'d','shop.talk-josh');await interact(page,'shop.talk-josh');
  await expect(page.locator('#result-copy')).toContainText('Conshohocken');
  await page.locator('button[data-action="service.prep-josh"]').click();
  await expect(page.locator('#result-title')).toHaveText('Josh · signal-path advice');
  await page.screenshot({path:info.outputPath('josh-service-advice.png')});
  await page.locator('#close-result').click();await expect(page.locator('#result-dialog')).not.toBeVisible();
  const chosen=await snapshot(page);expect(chosen.session.service?.preparation).toBe('josh');
  await page.reload();await ready(page);await page.locator('#debug-panel').evaluate(e=>e.setAttribute('hidden',''));
  expect((await snapshot(page)).session.service).toEqual(chosen.session.service);
  await interact(page,'shop.talk-josh');await expect(page.locator('#result-copy')).toContainText('advice is saved');
  await expect(page.locator('#decision-options button')).toHaveCount(0);
  expect((await snapshot(page)).session.energy).toBe(chosen.session.energy);
});
