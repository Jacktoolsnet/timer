import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';

test('level 28: early upper delivery stays on its ledge while the lower crate is safely reused',async({page},info)=>{
 test.setTimeout(600000);page.setDefaultTimeout(45000);
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="27"]').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
  const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  else await page.mouse.click(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  await expect(shell).toHaveAttribute('data-x',String(x),{timeout:45000});await expect(shell).toHaveAttribute('data-y',String(y),{timeout:45000});
  await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing');
 };
 const route=async(cells:number[][])=>{for(const [x,y] of cells)await tap(x,y);};
 // Prepare the receiver and pushing cells before putting the lower crate on I.
 await route([[1,9],[1,3],[4,3],[5,3],[5,5],[4,5],[5,5],[5,3],[1,3],[1,5],[2,5],[3,5]]);
 await page.waitForTimeout(1000);await tap(4,5);await expect(shell).toHaveAttribute('data-open-gates','3');
 // Reproduce the reported order. One aligned tap crosses the fragile support
 // and walks out to the other side; no hurried second tap is required.
 // Slow software WebGL advances fewer game ticks per wall-clock second.
 await route([[1,5],[1,2],[3,2]]);await expect(shell).toHaveAttribute('data-fragile','0',{timeout:45000});
 await page.waitForTimeout(3000);await expect(shell).toHaveAttribute('data-state','playing');
 // Explore beyond I, clear both destinations, then park the original crate.
 await route([[5,2],[5,4],[7,4],[7,5],[8,5],[8,4],[5,4],[5,2],[1,2],[1,5],[4,5],[5,5]]);
 await page.waitForTimeout(1000);await tap(6,5);await page.waitForTimeout(1500);
 await expect(shell,'only the occupied doorway remains open').toHaveAttribute('data-open-gates','1');
 await tap(4,5);await expect(shell).toHaveAttribute('data-open-gates','0');
 // Only now push the staged upper crate off its stone ledge into the shaft.
 await route([[1,5],[1,3],[3,3]]);await page.waitForTimeout(1000);await tap(4,3);
 await expect(shell).toHaveAttribute('data-open-gates','3',{timeout:45000});
 await route([[5,3],[5,4],[6,4],[6,5],[7,5]]);
 await expect(shell).toHaveAttribute('data-open-gates','4');await expect(shell).toHaveAttribute('data-crates','2');
 // Freeze before capturing the actual 3D board; both plates are now supplied.
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='hidden');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('level-28-safe-handover.png')});
 await page.locator('#robby-overlay').evaluate(el=>el.style.visibility='');
 expect(errors).toEqual([]);
});
