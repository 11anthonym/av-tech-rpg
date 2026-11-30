import { expect } from "@playwright/test";
import type { Page, TestInfo } from "@playwright/test";
import type { Diagnostics } from "../../src/app.ts";
import { shopLoad } from "../../src/content/ids.ts";
import {characterCast} from '../../src/content/cast.ts';
export const snapshot = (page: Page): Promise<Diagnostics> => page.evaluate(() => window.__AV3D__!.snapshot());
export async function ready(page: Page) { await expect(page.locator("#app")).toHaveAttribute("data-ready","true",{timeout:30000}); }
export async function go(page: Page, key: string, axis: number, target: number, greater: boolean) {
  const current=(await snapshot(page)).position[axis]!;
  if(greater?current>target:current<target)return;
  await page.keyboard.down(key);
  try { await page.waitForFunction(({axis,target,greater}) => {
    const value=window.__AV3D__!.snapshot().position[axis]!; return greater ? value>target : value<target;
  },{axis,target,greater},{timeout:30000}); } finally { await page.keyboard.up(key); }
}
export async function interact(page: Page, actionId: string) {
  await expect.poll(async()=>(await snapshot(page)).actionId).toBe(actionId);
  await page.keyboard.press("e");
}
export async function approach(page:Page,key:string,actionId:string){
  // Follow the contextual prompt using ordinary held-key input. Approaching
  // the counter head-on lets collision stop late key releases safely.
  await page.keyboard.down(key);
  try{await page.waitForFunction(id=>window.__AV3D__!.snapshot().actionId===id,actionId,{timeout:15000});}
  finally{await page.keyboard.up(key);}
}
export async function alignX(page:Page,min:number,max:number,pressMs=120){
  // Observe the landing after each bounded, ordinary key press. This avoids
  // relying on prompt polling's round-trip time to release a long-held key.
  for(let attempt=0;attempt<24;attempt++){
    const x=(await snapshot(page)).position[0]!;if(x>=min&&x<=max)break;
    await page.keyboard.press(x<min?'d':'a',{delay:pressMs});
  }
  const x=(await snapshot(page)).position[0]!;
  expect(x).toBeGreaterThanOrEqual(min);expect(x).toBeLessThanOrEqual(max);
}
export async function prepareVan(page:Page,info:Pick<TestInfo,"outputPath"|"attach">,options:{wideApproach?:boolean}={}) {
  const errors:string[]=[]; page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error") errors.push(m.text());});
  page.on("response",r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  await page.goto("./?debug=1"); await ready(page);
  expect((await snapshot(page)).supervisor).toMatchObject({identity:characterCast.supervisor.identity,meshes:characterCast.supervisor.meshes,joints:characterCast.supervisor.joints,position:[-5,0,-1]});
  await page.locator("#debug-panel").evaluate(e=>e.setAttribute("hidden",""));
  await page.getByRole("button",{name:"Pause / settings"}).click();
  await page.getByRole("combobox",{name:"Graphics quality"}).selectOption("low");
  await page.getByRole("button",{name:"Resume",exact:true}).click();
  await go(page,"a",0,-5.5,false);
  await interact(page,"shop.brief-supervisor");
  await expect(page.getByRole("heading",{name:"We’re Already Late"})).toBeVisible();
  await page.screenshot({path:info.outputPath("supervisor-briefing.png")});
  await page.getByRole("button",{name:"Back to shop"}).click();
  await interact(page,"shop.brief-supervisor"); await page.getByRole("button",{name:"Back to shop"}).click();
  expect((await snapshot(page)).session.energy).toBe(100);
  await go(page,"d",0,options.wideApproach?2.5:-2.7,true); await go(page,"w",2,3.4,true); await go(page,"a",0,-5.5,false);
  for(let i=0;i<3;i++) {
    // Re-centre every visit, including the return after a cargo reload. A late
    // coarse key release can otherwise walk past staging to the back corner.
    await alignX(page,-6.1,-4.9);
    // Finish the approach using the same prompt a player sees. Slow browser
    // key-up delivery can leave a coarse waypoint just outside arm's reach.
    await page.keyboard.down('w');
    try {await page.waitForFunction(()=>window.__AV3D__!.snapshot().actionId==='shop.pickup-equipment',undefined,{timeout:15000});}
    finally {await page.keyboard.up('w');}
    await interact(page,"shop.pickup-equipment");
    await expect.poll(async()=>(await snapshot(page)).session.carry).toEqual([shopLoad[i]]);
    // Repeated pickup cannot duplicate a group or charge energy twice.
    await page.keyboard.press("e");
    const carried=await snapshot(page); expect(carried.session.energy).toBe(98-i*2);
    await expect.poll(async()=>(await snapshot(page)).character?.carryPoseError ?? 1).toBeLessThan(.08);
    expect(carried.cargo.filter(c=>c.place==="carried")).toHaveLength(1);
    await page.screenshot({path:info.outputPath(`carry-${i}.png`)});
    if(i===0) {
      await page.reload(); await ready(page);
      await page.locator("#debug-panel").evaluate(e=>e.setAttribute("hidden",""));
      expect((await snapshot(page)).session.carry).toEqual([shopLoad[0]]);
      expect((await snapshot(page)).session.energy).toBe(98);
    }
    if(options.wideApproach)await go(page,'d',0,2.5,true);
    // Cross below the rack row. Its collision face begins at z=7.15 after
    // player radius; z=6.1 leaves room for a slow browser's key-up delivery.
    else {await go(page,"d",0,-2.7,true); await go(page,"w",2,6.1,true); await go(page,"d",0,2.5,true);}
    await go(page,"w",2,7.7,true); await go(page,"d",0,5.3,true);
    // Stay over the rear bumper: its collision face stops a late south-key
    // release. Beside the van that same release could miss the loading zone.
    await alignX(page,5.3,6.3);
    // A delayed release can reach the back wall, just outside the diagonal
    // load radius. Follow the visible prompt toward the rear doors; the van
    // itself safely stops late releases. Keep the real radius/assertions.
    if((await snapshot(page)).actionId!=='shop.load-van')await approach(page,'s','shop.load-van');
    await interact(page,"shop.load-van");
    expect((await snapshot(page)).position[1]).toBeCloseTo(.92,5);
    await expect.poll(async()=>(await snapshot(page)).session.loaded.length).toBe(i+1);
    expect((await snapshot(page)).session.carry).toEqual([]);
    await interact(page,"shop.load-van"); // Review is idempotent.
    await expect(page.getByRole("heading",{name:"Van #3 cargo"})).toBeVisible();
    await page.getByRole("button",{name:"Back to shop"}).click();
    await page.reload(); await ready(page);
    await page.locator("#debug-panel").evaluate(e=>e.setAttribute("hidden",""));
    expect((await snapshot(page)).session.loaded).toEqual(shopLoad.slice(0,i+1));
    if(i<2) {
      await go(page,"a",0,2.5,false);
      if(!options.wideApproach){await go(page,"s",2,6.1,false); await go(page,"a",0,-2.7,false);}
      await go(page,"s",2,3.4,false); await go(page,"a",0,-5.5,false);
    }
  }
  await expect(page.locator("#objective")).toContainText("ready for Center City East");
  const final=await snapshot(page);
  expect(final.session.loaded).toEqual([...shopLoad]); expect(final.session.energy).toBe(94);
  expect(final.cargo.every(c=>c.place==="loaded")).toBe(true);
  expect(final.session.tools).toEqual(["screwdriver"]); expect(final.errors).toEqual([]); expect(errors).toEqual([]);
  // A delayed key release can leave the player against the back wall. Walk
  // into the open aisle before testing camera recovery; retraction at that
  // wall is correct, not a failure to restore opacity.
  await go(page,'s',2,7.2,false);await go(page,'a',0,2.5,false);
  await alignX(page,2,3);
  await page.mouse.move(900,400); await page.mouse.down(); await page.mouse.move(540,400,{steps:16}); await page.mouse.up();
  await page.waitForFunction(()=>window.__AV3D__!.snapshot().camera.yaw>1.7 && window.__AV3D__!.snapshot().character?.opacity===1);
  await page.screenshot({path:info.outputPath("van-ready.png")});
  await page.context().storageState({path:info.outputPath("saved-session.json")});
  await info.attach("shop-checkpoints",{body:JSON.stringify(final,null,2),contentType:"application/json"});
  return final;
}
