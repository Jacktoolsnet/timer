import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {robbyCellBox} from '../src/lib/robby-tap';
test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('chapter three: distinct spatial workshops and localized journey on desktop and phone',async({page},info)=>{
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
   await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
   for(const name of ['mowers','magnets','barriers','transport-pads','flowers'])await expect(shell).toHaveAttribute('data-'+name,'0');
   await expect(shell).toHaveAttribute('data-crates',level===25?'1':'2');
   await expect(shell).toHaveAttribute('data-bombs',[25,29].includes(level)?'1':'0');
   await expect(shell).toHaveAttribute('data-fragile',level===29?'2':'0');
   await expect(shell).toHaveAttribute('data-switches',level===22?'1':'0');await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
   await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);await expect(page.locator('#robby-body')).toHaveText(copy.bodies[level]);
   const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-tick',tick!);
   if(lang==='de'){
    // Capture the real rendered board without the menu covering its architecture.
    await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');
    await page.locator('#robby-stage').screenshot({path:info.outputPath(`machines-${level+1}.png`)});
    await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
   }
   await page.locator('#robby-level-open').click();
  }
  await page.locator('#robby-level-back').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(errors).toEqual([]);
});


test('level 21 opens two different workrooms with a ledge push and leftward delivery using real board taps',async({page},info)=>{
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
 // Clear the left drop shaft and every pushing cell, then push once per tap.
 for(const [x,y] of [[2,5],[5,5],[5,6],[5,3],[4,3],[4,2],[2,2],[2,3],[3,3],[4,3]])await tap(x,y);
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:30000});
 // The first doorway is at mid-height; a different, leftward belt feeds room two.
 for(const [x,y] of [[5,3],[5,5],[8,5],[8,7],[8,4],[10,4],[11,4],[11,3],[9,3]])await tap(x,y);
 await expect(shell).toHaveAttribute('data-open-gates','2',{timeout:30000});
 await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-crates','2');
 // Freeze rendering before capturing: software WebGL can starve screenshot
 // stability checks even after all gameplay assertions have succeeded.
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('level-21-delivered-board.png')});
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
 await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[20]);
 expect(errors).toEqual([]);
});
