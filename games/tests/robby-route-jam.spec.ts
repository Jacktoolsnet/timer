import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';
import {robbyCopy} from '../src/lib/robby-copy';

test('a permanent cargo jam opens the blocked-level menu and allows a direct restart',async({page},info)=>{
 test.setTimeout(150000);
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // The actual level-28 mistake has a real-input engine replay in the unit
 // suite. This compact, initially solvable fixture checks the production menu
 // transition without coupling a browser test to a long campaign solution.
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  await request.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+'\nexport function robbyLevelRows(){return ["############","#R.....hImE#","#m1CmC1m#mm#","############","#mmmmmmmmmm#","#mmmmmmmmmm#","#mmmmmmmmmm#","############"];}\n'});
 });
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const tap=async(x:number,y:number)=>{
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
  const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:12,height:8},{x,y});
  expect(box.left+box.width/2).toBeGreaterThan(0);expect(box.left+box.width/2).toBeLessThan(rect.width);
  if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
  else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
  await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));await expect(shell).toHaveAttribute('data-walking','false');
 };
 // Clear the middle cell, return to the left, then mistakenly join the crates.
 for(const [x,y] of [[4,1],[4,2],[4,1],[2,1],[2,2]])await tap(x,y);
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,states:string[]=[];
  const observer=new MutationObserver(()=>{states.push(shell.dataset.state!);document.body.dataset.jamStates=states.join(',');if(shell.dataset.state==='blocked')observer.disconnect();});
  observer.observe(shell,{attributes:true,attributeFilter:['data-state']});
 });
 await tap(3,2);await expect(shell).toHaveAttribute('data-state','blocked',{timeout:30000});
 await expect(page.locator('#robby-overlay')).toBeVisible();await expect(page.locator('#robby-title')).toHaveText(robbyCopy.de.blockedTitle);
 await expect(page.locator('#robby-result')).toBeHidden();await expect(shell).toHaveAttribute('data-phase','playing');
 const states=await page.locator('body').getAttribute('data-jam-states');expect(states).toContain('result-transition');expect(states).not.toContain('impact');expect(states).not.toContain('lost');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-tick',tick!);
 if(info.project.name==='mobile')await page.locator('#robby-restart').tap();else await page.locator('#robby-restart').click();
 await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-crates','2');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
 expect(errors).toEqual([]);
});
