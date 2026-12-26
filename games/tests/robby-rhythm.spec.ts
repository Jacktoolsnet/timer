import {test,expect} from '@playwright/test';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';

for(const lang of ['de','en'] as const)test(`${lang}: revised rhythm workshops load through the real journey, countdown and pause menu`,async({page},info)=>{
 test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 // Keep software-WebGL CI responsive; geometry and CSS dimensions stay unchanged.
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,body:'{}'}));
 await page.goto(`/${lang}/jacktools-robby-quest/`);
 const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
 for(const [index,mowers,barriers] of [[60,1,2],[66,1,4],[69,2,5]]){
  await page.locator('#robby-level-open').click();
  const button=page.locator(`[data-robby-level="${index}"]`);
  await expect(button).toContainText(robbyCampaignCopy(lang).titles[index]);
  // Freeze the first real countdown frame through the HUD, as in the other
  // chooser regressions. Software WebGL must not turn a three-second countdown
  // into a hardware-dependent, minutes-long test.
  await page.evaluate(()=>{
   const shell=document.querySelector<HTMLElement>('#robby-shell')!,observer=new MutationObserver(()=>{
    if(shell.dataset.state==='countdown'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
   });observer.observe(shell,{attributes:true});
  });
  await button.click();
  await expect(shell).toHaveAttribute('data-level',String(index+1));await expect(shell).toHaveAttribute('data-state','paused',{timeout:30000});
  await expect(shell).toHaveAttribute('data-mowers',String(mowers));await expect(shell).toHaveAttribute('data-barriers',String(barriers));
  await expect(shell).toHaveAttribute('data-phase','playing');await expect(shell).toHaveAttribute('data-board-width','16');
  await expect(shell).toHaveAttribute('data-board-height','11');
  if(lang==='de'){
   // Snapshot the frozen board, then restore the actual menu for its assertions.
   const overlay=page.locator('#robby-overlay');await overlay.evaluate(el=>(el as HTMLElement).style.visibility='hidden');
   const clip=await page.locator('#robby-view').boundingBox();if(clip)await page.screenshot({path:info.outputPath(`rhythm-${index+1}.png`),clip});
   await overlay.evaluate(el=>(el as HTMLElement).style.visibility='');
  }
  await expect(page.locator('#robby-level-title')).toContainText(robbyCampaignCopy(lang).titles[index]);
  await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy(lang).bodies[index]);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
