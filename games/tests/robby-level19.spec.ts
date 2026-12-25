import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';
test('workshop 19: prepare the receiver through the side access before releasing the load',async({page},info)=>{
 test.setTimeout(300000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="18"]').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const go=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
  const position={x:box.left+box.width/2,y:box.top+box.height/2};
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+position.x,rect.y+position.y);
  else await canvas.click({position});
  await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));await expect(shell).toHaveAttribute('data-walking','false');
 };
 // Open gate I using the familiar fixed shelf; neither belt nor second crate is touched.
 for(const [x,y] of [[2,7],[1,7],[1,4],[5,4],[5,5],[4,5],[4,4],[2,4],[2,5],[3,5],[4,5]])await go(x,y);
 await expect(shell).toHaveAttribute('data-open-gates','1');
 // The new route goes BELOW the belt, through the former wall tile (10,6).
 for(const [x,y] of [[4,4],[6,4],[6,5],[8,5],[8,6],[11,6],[11,4],[11,3],[10,3]])await go(x,y);
 await page.waitForTimeout(1000);await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-open-gates','1');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('prepared-side-access.png')});
 // Only now remove the moss support, immediately continuing into the safe side cell.
 await go(8,3);await expect(shell).toHaveAttribute('data-open-gates','2',{timeout:30000});
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});
