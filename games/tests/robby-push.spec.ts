import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';
test('one tap or held key pushes only one cell; a fresh input allows the next push',async({page},info)=>{
 test.setTimeout(150000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // Only replace the map. Movement, timers, input and rendering are production code.
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===0?Array.from({length:11},(_,y)=>y===5?'#R.O..........E#':'################'):originalLevelRows(level);}\n`});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 const tapBeyond=async()=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x:7,y:5});
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
 };
 const stays=async(x:number)=>{await expect(shell).toHaveAttribute('data-x',String(x));await page.waitForTimeout(1000);await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-walking','false');await expect(page.locator('#robby-tap-target')).toBeHidden();};
 await tapBeyond();await stays(3);await tapBeyond();await stays(4);
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await stays(5);
 await page.keyboard.down('ArrowRight');await stays(5); // Browser/OS key repeat must not re-arm pushing.
 await page.keyboard.up('ArrowRight');await page.keyboard.down('ArrowRight');await stays(6);await page.keyboard.up('ArrowRight');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});

test('a crate cannot be pushed onto a conveyor by a distant tap or held keyboard input',async({page},info)=>{
 test.setTimeout(120000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===0?Array.from({length:11},(_,y)=>y===5?'#R.C>>........E#':'################'):originalLevelRows(level);}\n`});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x:7,y:5});
 if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
 else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
 await expect(shell).toHaveAttribute('data-x','2');await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-moves','1');
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await page.waitForTimeout(1000);await page.keyboard.up('ArrowRight');
 await expect(shell).toHaveAttribute('data-x','2');await expect(shell).toHaveAttribute('data-moves','1');await expect(shell).toHaveAttribute('data-crates','1');
 await page.locator('#robby-pause').click();expect(errors).toEqual([]);
});
