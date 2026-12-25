import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {robbyCellBox} from '../src/lib/robby-tap';
test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('new first chapter: localized real workshops, safe start, touch movement, countdown and pause',async({page},info)=>{
 test.setTimeout(360000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const langs=info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const;
 for(const lang of langs){
  const copy=robbyCampaignCopy(lang);await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible()){for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();}
  await expect(page.locator('#robby-body')).toHaveText(copy.bodies[0]);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
  await page.locator('#robby-level-open').click();
  for(let i=0;i<10;i++)await expect(page.locator(`[data-robby-level="${i}"] .robby-level-card-title`)).toHaveText(copy.titles[i]);
  const levels=lang==='de'?[0,7,9]:[0];
  for(const level of levels){
   await page.locator(`[data-robby-level="${level}"]`).click();await expect(shell).toHaveAttribute('data-level',String(level+1));
   await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
   for(const name of ['bombs','fragile','switches','mowers','magnets','barriers','transport-pads','flowers'])await expect(shell).toHaveAttribute('data-'+name,'0');
   await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
   if(level===0){
    const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x:3,y:8});
    if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
    else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
    await expect(shell).toHaveAttribute('data-x','3');await expect(page.locator('#robby-hearts')).toHaveText('1 / 8');
    if(lang==='de')await page.locator('#robby-stage').screenshot({path:info.outputPath('new-first-workshop.png')});
   }
   if(level===7&&lang==='de')await page.locator('#robby-stage').screenshot({path:info.outputPath('first-real-doorway.png')});
   await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
   await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);await expect(page.locator('#robby-body')).toHaveText(copy.bodies[level]);
   const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
   await page.locator('#robby-level-open').click();
  }
  await page.locator('#robby-level-back').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});

test('real first workshop completes by ordinary board taps and advances to the new second workshop',async({page},info)=>{
 test.setTimeout(240000);const copy=robbyCampaignCopy('de');
 await page.route('**/api/v1/games/robby/**',async r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();
  if(path.includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.includes('/preview/'))return r.fulfill({json:{rank:1,entries:[{points:body.points,steps:body.steps,elapsedMs:body.elapsedMs,rank:1,isOwn:true}]}});
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
 };
 // A readable walking route through the actual shipped map. No engine substitution.
 for(const [x,y] of [[5,8],[5,6],[3,6],[3,5],[3,2],[8,2],[11,2],[11,3],[13,3],[13,4]]){
  await tap(x,y);await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));await expect(shell).toHaveAttribute('data-walking','false');
 }
 await expect(page.locator('#robby-hearts')).toHaveText('8 / 8');await expect(shell).toHaveAttribute('data-points','800');
 await tap(13,2);await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await page.locator('#robby-publish-skip').click();
 await expect(shell).toHaveAttribute('data-level','2',{timeout:30000});await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await page.locator('#robby-pause').click();
 await expect(page.locator('#robby-body')).toHaveText(copy.bodies[1]);await expect(shell).toHaveAttribute('data-bombs','0');await expect(shell).toHaveAttribute('data-crates','0');
});
