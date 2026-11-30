import {test,expect} from '@playwright/test';
import {ready,snapshot,approach,interact,go,alignX} from './flows/shop-prep.ts';
import {characterCast} from '../src/content/cast.ts';

test.use({video:process.platform==='linux'||process.env.RECORD_VIDEO==='1'?{mode:'on',size:{width:960,height:540}}:'off'});
test.afterEach(async({page})=>{if(!page.isClosed())await page.goto('about:blank');});
test('Josh is taller, distinct, animated and directly approachable; introduction survives reload',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  await page.goto('./?debug=1');await ready(page);
  await page.getByRole('button',{name:'Pause / settings'}).click();await page.getByRole('combobox',{name:'Graphics quality'}).selectOption('low');
  await page.getByRole('checkbox',{name:'Show diagnostics'}).uncheck();await page.getByRole('button',{name:'Resume',exact:true}).click();
  const initial=await snapshot(page);expect(initial.josh).toMatchObject({...characterCast.josh,visible:true,position:[3.8,0,-5.4]});
  expect(initial.josh!.height).toBeGreaterThan(initial.character!.height);
  expect(initial.josh!.identity).not.toBe(initial.supervisor!.identity);
  await approach(page,'d','shop.talk-josh');
  // Dock on the person's flat collision face before orbiting. A coarse
  // sideways stop after rotation could overshoot beside the person, where
  // forward movement would slide past him and lose the interaction prompt.
  await alignX(page,3.6,4.0,60);await go(page,'s',2,-4.75,false);
  await expect.poll(async()=>(await snapshot(page)).actionId).toBe('shop.talk-josh');
  const docked=(await snapshot(page)).position;
  await page.mouse.move(100,350);await page.mouse.down();await page.mouse.move(100+Math.PI/.005,350,{steps:16});await page.mouse.up();
  await expect.poll(async()=>Math.abs((await snapshot(page)).camera.yaw)).toBeCloseTo(Math.PI,1);
  for(let i=0;i<7;i++){
    const distance=(await snapshot(page)).camera.distance;await page.mouse.wheel(0,-250);
    await expect.poll(async()=>(await snapshot(page)).camera.distance).toBeLessThan(distance);
  }
  await expect.poll(async()=>(await snapshot(page)).camera.distance).toBeLessThan(3);
  await page.getByRole('button',{name:'Pause / settings'}).click();await page.getByRole('combobox',{name:'Graphics quality'}).selectOption('high');await page.getByRole('button',{name:'Resume',exact:true}).click();
  await page.screenshot({path:info.outputPath('josh-tall-hair-glasses.png')});
  await page.getByRole('button',{name:'Pause / settings'}).click();await page.getByRole('combobox',{name:'Graphics quality'}).selectOption('low');await page.getByRole('button',{name:'Resume',exact:true}).click();
  const afterCamera=(await snapshot(page)).position;
  expect(afterCamera[0]).toBeCloseTo(docked[0]!,4);expect(afterCamera[2]).toBeCloseTo(docked[2]!,4);
  await interact(page,'shop.talk-josh');await expect(page.locator('#result-title')).toHaveText('Josh · shop technician');
  await expect(page.locator('#result-copy')).toContainText('Introduction saved');await page.locator('#close-result').click();
  await expect.poll(async()=>(await snapshot(page)).session.josh.introduced).toBe(true);
  await page.reload();await ready(page);await page.locator('#debug-panel').evaluate(e=>e.setAttribute('hidden',''));
  const restored=await snapshot(page);expect(restored.session.josh.introduced).toBe(true);expect(restored.josh?.identity).toBe(initial.josh?.identity);
  await expect.poll(async()=>(await snapshot(page)).josh?.idleFrame).not.toBe(restored.josh?.idleFrame);
  await interact(page,'shop.talk-josh');await expect(page.locator('#result-copy')).toContainText('Rapport: introduced');
  expect((await snapshot(page)).session.career).toEqual(initial.session.career);expect(errors).toEqual([]);
  await info.attach('josh-render-observation',{body:JSON.stringify(await snapshot(page),null,2),contentType:'application/json'});
});
test('a missing Josh asset fails explicitly without substituting another person',async({page})=>{
  await page.route('**/josh.glb',r=>r.fulfill({status:404,body:'missing Josh'}));
  await page.goto('./?debug=1');await expect(page.locator('#error-panel')).toBeVisible({timeout:30000});
  expect((await snapshot(page)).josh).toBeNull();await expect(page.locator('#error-copy')).toContainText('josh.glb');
});
