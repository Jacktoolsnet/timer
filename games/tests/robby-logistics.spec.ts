import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {robbyCellBox} from '../src/lib/robby-tap';
test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('chapter two: localized journey, real workshops, safe countdown and pause on desktop and phone',async({page},info)=>{
 test.setTimeout(420000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const langs=info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const;
 for(const lang of langs){
  const copy=robbyCampaignCopy(lang);await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible()){for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();}
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
  await expect(page.locator('#robby-chapter-1')).toContainText(copy.chapters[1]);
  for(let i=10;i<20;i++)await expect(page.locator(`[data-robby-level="${i}"] .robby-level-card-title`)).toHaveText(copy.titles[i]);
  for(const level of lang==='de'?[10,12,19]:[10]){
   await page.locator(`[data-robby-level="${level}"]`).click();await expect(shell).toHaveAttribute('data-level',String(level+1));
   await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
   for(const name of ['bombs','fragile','switches','mowers','magnets','barriers','transport-pads','flowers'])await expect(shell).toHaveAttribute('data-'+name,'0');
   await expect(shell).toHaveAttribute('data-crates',level===19?'2':'1');await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
   await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
   await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);await expect(page.locator('#robby-body')).toHaveText(copy.bodies[level]);
   const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
   if(lang==='de')await page.locator('#robby-stage').screenshot({path:info.outputPath(`logistics-${level+1}.png`)});
   await page.locator('#robby-level-open').click();
  }
  await page.locator('#robby-level-back').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});

test('the first conveyor workshop is completed with ordinary board taps and advances to workshop 14',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/robby/**',async r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();
  if(path.includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.includes('/preview/'))return r.fulfill({json:{rank:1,entries:[{points:body.points,steps:body.steps,elapsedMs:body.elapsedMs,rank:1,isOwn:true}]}});
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="12"]').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
  await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));await expect(shell).toHaveAttribute('data-walking','false');
 };
 // A straight run across the support includes the familiar immediate escape.
 for(const [x,y] of [[2,8],[7,8],[7,5],[6,5],[6,4],[3,4]])await tap(x,y);
 await expect(shell).toHaveAttribute('data-open-gates','1');
 for(const [x,y] of [[2,4],[2,2],[3,2],[3,1],[7,1],[7,2],[8,2],[8,5],[10,5],[10,2],[11,2],[11,4],[13,4],[13,8],[11,8],[11,7],[13,7]])await tap(x,y);
 await expect(page.locator('#robby-hearts')).toHaveText('8 / 8');await expect(shell).toHaveAttribute('data-points','800');
 // The final tap changes the level instead of leaving a stopped walking target.
 const canvas=page.locator('#robby-canvas');const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x:13,y:2});
 if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
 else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
 await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await page.locator('#robby-publish-skip').click();
 await expect(shell).toHaveAttribute('data-level','14',{timeout:30000});await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await page.locator('#robby-pause').click();
 await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[13]);expect(errors).toEqual([]);
});
