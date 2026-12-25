import {test,expect} from '@playwright/test';
for(const reduced of [false,true])test(`Robby transport: ${reduced?'reduced motion':'dissolve, materialize and freeze puzzle time'}`,async({page},info)=>{
 test.setTimeout(150000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===0?Array.from({length:11},(_,y)=>y===5?'#Rp...h.p.....E#':'################'):originalLevelRows(level);}\n`});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});await page.locator('#robby-stage').focus();await page.keyboard.press('ArrowRight');
 if(!reduced){
 await expect(shell).toHaveAttribute('data-state','transporting');await expect(view).toHaveAttribute('data-transport-phase','departing');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(100);await expect(shell).toHaveAttribute('data-tick',tick!);
 await expect(view).toHaveAttribute('data-transport-phase','arriving');
 await page.screenshot({path:'/tmp/robby-transport-'+info.project.name+'.png'});
 await expect(shell).toHaveAttribute('data-state','playing');
 }
 await expect(view).toHaveAttribute('data-transport-phase','idle');await expect(shell).toHaveAttribute('data-x','8');
 await expect(shell).toHaveAttribute('data-moves','1');
 if(!reduced){
  await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-x','9');
  await page.keyboard.press('ArrowLeft');await expect(shell).toHaveAttribute('data-state','transporting');
 }
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await expect(view).toHaveAttribute('data-transport-phase','idle');expect(errors).toEqual([]);
});
