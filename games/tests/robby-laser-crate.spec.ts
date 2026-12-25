import {test,expect} from '@playwright/test';
test('a required crate burned by a closing laser opens the blocked-level menu',async({page},info)=>{
 test.setTimeout(120000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // Only fixture the board and its clock. Production simulation and route check
 // must remove the weight and open the ordinary restart menu themselves.
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(').replace(/export function newRobby\(/,'function originalNewRobby(')+`\nexport function robbyLevelRows(level=0){return level===0?Array.from({length:11},(_,y)=>y===5?'#R.Z.1..I.h...E#':'################'):originalLevelRows(level);}\nexport function newRobby(...args){const s=originalNewRobby(...args);if(s.tiles[5*s.width+3]==='barrier'){s.objects.push({id:0,kind:'crate',x:3,y:5,moving:false});s.tick=ROBBY_BARRIER_CLOSED_TICKS+ROBBY_BARRIER_OPEN_TICKS-1;}return s;}\n`});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});await expect(shell).toHaveAttribute('data-crates','0');
 await expect(page.locator('#robby-title')).toContainText('versperrt');expect(errors).toEqual([]);
});
