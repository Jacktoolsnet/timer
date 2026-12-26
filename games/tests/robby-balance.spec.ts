import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {newRobby,robbyLevelRows} from '../src/lib/robby-engine';
import {robbyCellBox} from '../src/lib/robby-tap';

test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"error":"offline"}'}));
});

test('balance chapter: localized journey, new layouts and hints on desktop and phone',async({page},info)=>{
 test.setTimeout(420000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const languages=info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const;
 for(const lang of languages){
  const c=robbyCampaignCopy(lang);await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible()){for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();}
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
  await expect(page.locator('#robby-chapter-4')).toContainText(c.chapters[4]);
  for(let i=40;i<50;i++)await expect(page.locator(`[data-robby-level="${i}"] .robby-level-card-title`)).toHaveText(c.titles[i]);
  const levels=lang!=='de'?[40]:info.project.name==='desktop'?[40,41,43,44,45,47,48,49]:[40,44,49];
  for(const i of levels){
   const g=newRobby(robbyLevelRows(i));await page.locator(`[data-robby-level="${i}"]`).click();await expect(shell).toHaveAttribute('data-level',String(i+1));
   await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
   await expect(page.locator('#robby-body')).toHaveText(c.bodies[i]);await expect(page.locator('#robby-level-title')).toContainText(c.titles[i]);
   await expect(shell).toHaveAttribute('data-transport-pads',String(g.portals?.reduce((n,p)=>n+p.ends.length,0)??0));await expect(shell).toHaveAttribute('data-crates',String(g.objects.filter(o=>o.kind==='crate').length));
   await expect(shell).toHaveAttribute('data-bombs',String(g.objects.filter(o=>o.kind==='bomb').length));await expect(shell).toHaveAttribute('data-switches',String(g.circuits?.reduce((n,c)=>n+(c.switches?.length??0),0)??0));
   await expect(shell).toHaveAttribute('data-mowers',String(g.mowers?.length??0));
   for(const kind of ['magnets','barriers'])await expect(shell).toHaveAttribute('data-'+kind,'0');
   const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
   if(lang==='de'&&[43,45,48,49].includes(i)){
    await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');
    await page.locator('#robby-stage').screenshot({path:info.outputPath(`balance-${i+1}.png`)});
    await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
   }
   await page.locator('#robby-level-open').click();
  }
  await page.locator('#robby-level-back').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});

test('workshop 41: mouse and touch reach the receiver through the actual freight portal',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="40"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number,arrival={x,y})=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(arrival.x),{timeout:60000});await expect(shell).toHaveAttribute('data-y',String(arrival.y),{timeout:60000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 };
 await tap(1,1);await tap(1,4);await tap(5,4);await tap(5,3);await tap(6,3,{x:10,y:2});
 await expect(shell).toHaveAttribute('data-warps','1');await expect(shell).toHaveAttribute('data-crates','4');
 // A resident crate blocks the dock: prepare its own receiver, then unload it sideways.
 await tap(11,2);await tap(11,5);await tap(11,1);await tap(9,1);await tap(9,3);await tap(10,3);
 await expect(shell).toHaveAttribute('data-open-gates','2',{timeout:60000});
 await page.locator('#robby-stage').screenshot({path:info.outputPath('workshop-41-dock-cleared.png')});
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});

test('workshop 42: individual lamps explain the shared I gate and a crate plus Robby opens both doors',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="41"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(x),{timeout:60000});await expect(shell).toHaveAttribute('data-y',String(y),{timeout:60000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing');
 };
 await expect(view).toHaveAttribute('data-circuit-inputs','1:0/2,3:0/2');await expect(view).toHaveAttribute('data-circuit-input-lights','10');
 await tap(1,4);await expect(view).toHaveAttribute('data-circuit-inputs','1:1/2,3:0/2');await expect(shell).toHaveAttribute('data-open-gates','0');
 await tap(1,1);await expect(view).toHaveAttribute('data-circuit-inputs','1:0/2,3:0/2');
 await tap(3,1);await tap(3,2);await tap(2,2); // a single leftward push; the crate falls onto the first plate
 await expect(view).toHaveAttribute('data-circuit-inputs','1:1/2,3:0/2',{timeout:60000});await expect(shell).toHaveAttribute('data-open-gates','0');
 // The added III crate must leave the shaft before Robby or freight can use it.
 await tap(3,2);await tap(3,4);await tap(7,4);await tap(7,2);await tap(9,2);await tap(9,4);
 await tap(9,2);await tap(7,2);await tap(7,3);await tap(8,3);
 await expect(view).toHaveAttribute('data-circuit-inputs','1:1/2,3:1/2',{timeout:60000});await tap(8,7);
 await expect(view).toHaveAttribute('data-circuit-inputs','1:2/2,3:1/2');await expect(shell).toHaveAttribute('data-open-gates','2');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('workshop-42-two-inputs.png')});
 await tap(8,6);await expect(view).toHaveAttribute('data-circuit-inputs','1:1/2,3:1/2');await expect(shell).toHaveAttribute('data-open-gates','0');
 await page.locator('#robby-pause').click();await expect(page.locator('#robby-body')).toContainText('gleichzeitig');
 expect(errors).toEqual([]);
});

test('workshop 44: mouse and touch release the left freight, then reverse only the sorting bridge',async({page},info)=>{
 test.setTimeout(360000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="43"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number,arrival={x,y})=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(arrival.x),{timeout:60000});await expect(shell).toHaveAttribute('data-y',String(arrival.y),{timeout:60000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing');
 };
 await expect(shell).toHaveAttribute('data-belt-directions','-1,-1,-1,-1,-1,-1,-1');
 await tap(1,7);await tap(3,7);await tap(4,7);await tap(4,5);await tap(3,5);await tap(3,4);await tap(2,4,{x:3,y:3});
 await tap(3,2);await tap(4,2);await tap(5,2);await tap(6,2);
 await expect(view).toHaveAttribute('data-circuit-inputs','1:1/3,2:0/2',{timeout:60000});
 await expect(shell).toHaveAttribute('data-latched','0');await expect(shell).toHaveAttribute('data-open-gates','0');
 // Clear the shared landing to its neighbouring plate before another left delivery.
 await tap(4,2);await tap(3,2);await tap(3,3,{x:2,y:4});await tap(3,4);await tap(3,5);await tap(2,5);
 await tap(3,5);await tap(4,5);await tap(4,9);await tap(7,9);await tap(6,9);
 await expect(shell).toHaveAttribute('data-latched','1');await expect(shell).toHaveAttribute('data-belt-directions','1,1,1,1,1,1,1');
 await expect(view).toHaveAttribute('data-circuit-inputs','1:1/3,2:0/2');await expect(shell).toHaveAttribute('data-open-gates','0');
 await page.locator('#robby-pause').click();await expect(page.locator('#robby-level-title')).toContainText('Die sortierende Brücke');
 expect(errors).toEqual([]);
});

test('chapter five mowers: live garden visit through A, then the protected-workshop briefing',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="44"]').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 await expect(shell).toHaveAttribute('data-mowers','1');await expect(view).toHaveAttribute('data-mowers','1');
 await expect(shell).toHaveAttribute('data-mower-x','9',{timeout:60000});
 const tap=async(x:number,y:number,arrival={x,y})=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
  await expect(shell).toHaveAttribute('data-x',String(arrival.x),{timeout:60000});await expect(shell).toHaveAttribute('data-y',String(arrival.y),{timeout:60000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing');
 };
 await tap(1,2);await tap(2,2,{x:6,y:3});await tap(7,3);await expect(shell).toHaveAttribute('data-hearts','1');await tap(6,3,{x:2,y:2});
 await page.locator('#robby-pause').click();await expect(page.locator('#robby-body')).toContainText('Mähroboter');
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');await page.locator('#robby-stage').screenshot({path:info.outputPath('mower-garden-45.png')});await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
 await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="47"]').click();await page.locator('#robby-pause').click();
 await expect(shell).toHaveAttribute('data-state','paused');await expect(shell).toHaveAttribute('data-mowers','1');await expect(view).toHaveAttribute('data-mowers','1');
 await expect(shell).toHaveAttribute('data-mower-x','1');await expect(shell).toHaveAttribute('data-mower-y','5');
 await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[47]);
 await expect(page.locator('#robby-body')).toContainText('Gehegetür');const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');await page.locator('#robby-stage').screenshot({path:info.outputPath('mower-workshop-48.png')});await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
