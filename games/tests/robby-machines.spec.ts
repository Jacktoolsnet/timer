import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {robbyCellBox} from '../src/lib/robby-tap';
test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('chapter three: localized journey, real workshops, switches, supports and bombs on desktop and phone',async({page},info)=>{
 test.setTimeout(420000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const langs=info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const;
 for(const lang of langs){
  const copy=robbyCampaignCopy(lang);await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible()){for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();}
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();
  await expect(page.locator('#robby-chapter-2')).toContainText(copy.chapters[2]);
  for(let i=20;i<30;i++)await expect(page.locator(`[data-robby-level="${i}"] .robby-level-card-title`)).toHaveText(copy.titles[i]);
  for(const level of lang==='de'?[20,22,25,29]:[20]){
   await page.locator(`[data-robby-level="${level}"]`).click();await expect(shell).toHaveAttribute('data-level',String(level+1));
   await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
   for(const name of ['mowers','magnets','barriers','transport-pads','flowers'])await expect(shell).toHaveAttribute('data-'+name,'0');
   await expect(shell).toHaveAttribute('data-crates',level===29?'4':'2');
   await expect(shell).toHaveAttribute('data-bombs',[25,29].includes(level)?'1':'0');
   await expect(shell).toHaveAttribute('data-fragile',level===29?'3':level===22?'1':'0');
   await expect(shell).toHaveAttribute('data-switches',level===25?'0':'1');await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
   await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
   await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);await expect(page.locator('#robby-body')).toHaveText(copy.bodies[level]);
   const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
   if(lang==='de')await page.locator('#robby-stage').screenshot({path:info.outputPath(`machines-${level+1}.png`)});
   await page.locator('#robby-level-open').click();
  }
  await page.locator('#robby-level-back').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});


test('level 21 continues the two deliveries and adds only one routing choice using real board taps',async({page},info)=>{
 test.setTimeout(300000);page.setDefaultTimeout(30000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="20"]').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
  await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));await expect(shell).toHaveAttribute('data-walking','false');
 };
 // Prepare the right receiver, then explicitly reverse only its belt.
 for(const [x,y] of [[1,9],[1,6],[9,6],[9,7],[9,4],[6,4],[6,8]])await tap(x,y);
 await expect(shell).toHaveAttribute('data-latched','1');await expect(shell).toHaveAttribute('data-open-gates','0');
 // Keep the familiar moss below the left plate, prepare, then cross beneath its source.
 for(const [x,y] of [[6,6],[4,6],[4,7],[4,4],[2,4],[2,3],[4,3]])await tap(x,y);
 await expect(shell).toHaveAttribute('data-open-gates','0');
 // Cross beneath the second source from the right, with an immediate escape built into the tap run.
 for(const [x,y] of [[6,3],[6,4],[9,4],[9,3],[7,3]])await tap(x,y);
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:30000});
 await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-crates','2');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('level-21-delivered-board.png')});
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[20]);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('two-deliveries.png')});expect(errors).toEqual([]);
});
