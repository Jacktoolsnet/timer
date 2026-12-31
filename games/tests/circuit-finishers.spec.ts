import {test,expect} from './fixtures';

// Only the test's HTTP response places the real game just before the finish.
// Production code has no shortcuts/test API; AI and results use the real loop.
for(const route of ['jacktools-racer-circuit','jacktools-racer-speedway'])test(route+': finish overlay fills rival times progressively and restart clears the old field',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 let seeded=false;
 await page.route('**/src/scripts/circuit.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  expect(source).toContain('return next;');seeded=true;
  const body=source.replace('return next;',`if(!globalThis.__circuitFinishTestSeeded){next.phase='racing';next.elapsed=next.laps*60;
   for(const c of next.cars){
    c.completed=next.laps-1;c.gates=next.laps*4-1;c.lapTimes=Array(next.laps-1).fill(60);c.lapStarted=next.elapsed-60;
    c.distance=next.course.length*next.laps-(c.id===0?.01:90+c.id*65);c.offset=0;c.target=0;c.speed=70;c.heading=next.course.sample(c.distance).heading;
   }
   globalThis.__circuitFinishTestSeeded=true;}return next;`);
  await request.fulfill({response,body});
 });
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{ticket:'c'.repeat(64),entries:[],ownRun:null}}));
 await page.setViewportSize({width:info.project.name==='mobile'?390:1000,height:900});
 await page.goto('/de/'+route+'/');const shell=page.locator('#circuit-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});expect(seeded).toBe(true);await expect(page.locator('#circuit-publish')).toBeHidden();
 await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','finished',{timeout:30000});
 const table=page.locator('#circuit-classification'),finished=table.locator('tr[data-finished=true]');
 await expect(finished).toHaveCount(1);await expect(table.locator('tr[data-finished=false]')).toHaveCount(7);
 const total=await page.locator('#circuit-total').textContent(),distance=await shell.getAttribute('data-distance');
 const own=await table.locator('tr[data-player=true]').textContent();
 await expect.poll(()=>finished.count(),{timeout:15000}).toBeGreaterThan(1);
 expect(await finished.count()).toBeLessThan(8);
 await expect(finished).toHaveCount(8,{timeout:45000});
 const actions=page.locator('#circuit-overlay .game-play-actions'),publish=page.locator('#circuit-publish'),restart=page.locator('#circuit-start');
 await actions.scrollIntoViewIfNeeded();await expect(publish).toBeVisible();await expect(restart).toBeVisible();
 const a=(await publish.boundingBox())!,b=(await restart.boundingBox())!;
 expect(Math.abs(a.y-b.y)).toBeLessThan(1);expect(Math.abs(a.height-b.height)).toBeLessThan(1);
 expect(Math.abs(a.width-b.width)).toBeLessThan(1);expect(b.x).toBeGreaterThan(a.x+a.width);
 expect(await actions.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 for(const cell of await table.locator('.classification-time').allTextContents())expect(cell).toMatch(/^\d+:\d{2}\.\d{3}$/);
 await expect(page.locator('#circuit-total')).toHaveText(total!);await expect(shell).toHaveAttribute('data-distance',distance!);
 await expect(page.locator('#circuit-final-position')).toHaveText('1 / 8');
 await expect(table.locator('tr[data-player=true]')).toHaveText(own!);
 await page.locator('#circuit-overlay').screenshot({path:info.outputPath('completed-classification.png')});
 // Restart while the same page/animation callback lives; no old async job may
 // repopulate the result. Subsequent runs use the untouched starting grid.
 await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(page.locator('#circuit-result')).toBeHidden();await expect(publish).toBeHidden();await page.keyboard.press('Space');
 await expect(shell).toHaveAttribute('data-state','paused');await page.waitForTimeout(300);
 await expect(page.locator('#circuit-result')).toBeHidden();expect(errors).toEqual([]);
});
