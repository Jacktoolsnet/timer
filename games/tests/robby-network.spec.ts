import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {newRobby,robbyLevelRows} from '../src/lib/robby-engine';
import {robbyCellBox} from '../src/lib/robby-tap';
import {robbyCopy} from '../src/lib/robby-copy';

test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"error":"offline"}'}));
});

test('network chapter: localized journey, new layouts and hints on desktop and phone',async({page},info)=>{
 test.setTimeout(420000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const languages=info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const;
 for(const lang of languages){
  const c=robbyCampaignCopy(lang);await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible()){for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();}
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
  await expect(page.locator('#robby-chapter-3')).toContainText(c.chapters[3]);
  for(let i=30;i<40;i++)await expect(page.locator(`[data-robby-level="${i}"] .robby-level-card-title`)).toHaveText(c.titles[i]);
  const levels=lang!=='de'?[30]:info.project.name==='desktop'?[30,33,34,35,37,39]:[30,35,39];
  for(const i of levels){
   const g=newRobby(robbyLevelRows(i));await page.locator(`[data-robby-level="${i}"]`).click();await expect(shell).toHaveAttribute('data-level',String(i+1));
   await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
   await expect(page.locator('#robby-body')).toHaveText(c.bodies[i]);await expect(page.locator('#robby-level-title')).toContainText(c.titles[i]);
   await expect(shell).toHaveAttribute('data-transport-pads','2');await expect(shell).toHaveAttribute('data-crates',String(g.objects.filter(o=>o.kind==='crate').length));
   await expect(shell).toHaveAttribute('data-bombs',String(g.objects.filter(o=>o.kind==='bomb').length));await expect(shell).toHaveAttribute('data-switches',i===35?'1':'0');
   for(const kind of ['mowers','magnets','barriers'])await expect(shell).toHaveAttribute('data-'+kind,'0');
   const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
   if(lang==='de'&&[30,34,39].includes(i)){
    await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');
    await page.locator('#robby-stage').screenshot({path:info.outputPath(`network-${i+1}.png`)});
    await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
   }
   await page.locator('#robby-level-open').click();
  }
  await page.locator('#robby-level-back').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});

test('workshop 31: the first inspection portal really brings Robby into the separate gallery',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="30"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number,arrival={x,y})=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(arrival.x),{timeout:45000});await expect(shell).toHaveAttribute('data-y',String(arrival.y),{timeout:45000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 };
 await tap(1,9);await tap(1,2);await tap(4,2,{x:14,y:1});
 await expect(shell).toHaveAttribute('data-warps','1');await tap(14,3);await expect(shell).toHaveAttribute('data-hearts','3');
 await expect(shell).toHaveAttribute('data-crates','2');await expect(shell).toHaveAttribute('data-fragile','1');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 expect(errors).toEqual([]);
});

test('workshop 32: an early delivery blocking A opens the dead-end menu without a death',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="31"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
  const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(x),{timeout:45000});await expect(shell).toHaveAttribute('data-y',String(y),{timeout:45000});
  await expect(shell).toHaveAttribute('data-walking','false');
 };
 await tap(2,2);
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,states:string[]=[];
  const observer=new MutationObserver(()=>{states.push(shell.dataset.state!);document.body.dataset.arrivalStates=states.join(',');if(shell.dataset.state==='blocked')observer.disconnect();});
  observer.observe(shell,{attributes:true,attributeFilter:['data-state']});
 });
 // Walk across the fragile support, then stay safely to its right. Never visit
 // A first: the receiving shaft is still covered in moss when the crate lands.
 await tap(4,2);await expect(shell).toHaveAttribute('data-state','blocked',{timeout:60000});
 await expect(shell).toHaveAttribute('data-phase','playing');await expect(shell).toHaveAttribute('data-fragile','0');
 await expect(shell).toHaveAttribute('data-open-gates','0');await expect(page.locator('#robby-title')).toHaveText(robbyCopy.de.blockedTitle);
 await expect(page.locator('#robby-overlay')).toBeVisible();await expect(page.locator('#robby-result')).toBeHidden();
 const states=await page.locator('body').getAttribute('data-arrival-states');expect(states).toContain('result-transition');expect(states).not.toContain('impact');expect(states).not.toContain('lost');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-tick',tick!);
 if(info.project.name==='mobile')await page.locator('#robby-restart').tap();else await page.locator('#robby-restart').click();
 await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-moves','0');
 await expect(shell).toHaveAttribute('data-fragile','1');await expect(shell).toHaveAttribute('data-crates','2');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});await page.locator('#robby-pause').click();
 await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});

test('workshop 36: moss-covered A can be recovered through its independent service passage',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="35"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number,arrival={x,y})=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
  const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(arrival.x),{timeout:45000});await expect(shell).toHaveAttribute('data-y',String(arrival.y),{timeout:45000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 };
 const settle=async(ticks:number)=>{const tick=Number(await shell.getAttribute('data-tick'));await expect.poll(async()=>Number(await shell.getAttribute('data-tick')),{timeout:60000}).toBeGreaterThan(tick+ticks);};
 await tap(6,9);await tap(6,7);await expect(shell).toHaveAttribute('data-belt-directions','-1,-1,-1');
 await tap(6,2);await tap(2,2); // cross BOTH supports, before inspecting A
 await expect(shell).toHaveAttribute('data-fragile','0',{timeout:60000});await settle(12);
 await expect(shell).toHaveAttribute('data-open-gates','0');
 // A is occupied. Reach its moss through the lower passage without opening
 // any gate. Clear the bottom first, then walk ACROSS the upper moss tile so
 // Robby automatically uses the normal warning tick to escape the falling load.
 for(const [x,y] of [[6,2],[6,6],[5,6],[5,8],[8,8],[8,7],[9,7],[9,5],[10,5],[10,3],[9,3],[10,3],[10,2],[8,2]])await tap(x,y);
 await settle(6);await expect(shell).toHaveAttribute('data-crates','3');
 await tap(8,1);await tap(9,1,{x:2,y:3});await tap(2,2);await tap(2,3,{x:9,y:1});
 await expect(shell).toHaveAttribute('data-open-gates','0');
 await expect(shell).toHaveAttribute('data-phase','playing');await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[35]);
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('network-36-early-deliveries.png')});
 expect(errors).toEqual([]);
});
