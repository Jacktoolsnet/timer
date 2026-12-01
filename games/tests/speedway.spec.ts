import {test,expect} from './fixtures';
test('all languages offer both real circuits with distinct routes and six-lap Speedway metadata',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/jacktools-racer-circuits/');await expect(page.locator('.track-card')).toHaveCount(2);
  await expect(page.locator('[data-track=jacktools-speedway]')).toContainText('JackTools Speedway');
  await expect(page.locator('[data-track=jacktools-speedway] [data-track-start]')).toHaveAttribute('href','/'+lang+'/jacktools-racer-speedway/');
  await expect(page.locator('[data-track=neon-ring] [data-track-start]')).toHaveAttribute('href','/'+lang+'/jacktools-racer-circuit/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
test('Speedway starts a separate six-lap race, drives into real banking and returns to track selection',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const tickets:any[]=[];
 await page.route('**/api/v1/games/racer/**',async route=>{if(route.request().url().includes('tickets')){tickets.push(route.request().postDataJSON());await route.fulfill({json:{ticket:'a'.repeat(64)}});}else await route.fulfill({json:{entries:[],ownRun:null}});});
 await page.goto('/de/jacktools-racer-speedway/');const shell=page.locator('#circuit-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(shell).toHaveAttribute('data-track','jacktools-speedway');await expect(page.locator('#circuit-lap')).toHaveText('1 / 6');
 await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await expect.poll(()=>tickets.length).toBe(1);expect(tickets[0].board).toEqual({game:'jacktools-racer',mode:'circuit',track:'jacktools-speedway',ruleset:'speedway-v1'});
 await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await shell.getAttribute('data-distance')),{timeout:60000}).toBeGreaterThan(360);await page.keyboard.up('ArrowUp');
 await page.locator('#circuit-stage').screenshot({path:info.outputPath('speedway-real-drive.png')});
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#circuit-change-track').click();await expect(page).toHaveURL('/de/jacktools-racer-circuits/');await expect(page.locator('.track-card')).toHaveCount(2);expect(errors).toEqual([]);
});
test('production arena and banked cockpit render at the grid and on a steep turn',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/speedway-scene-fixture/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><body style="margin:0;background:#050b22"><div id="stage" style="width:100vw;height:100vh"><canvas id="view"></canvas><canvas id="circuit-map" style="display:none"></canvas></div><script type="module">
 import {createCircuitScene} from '/src/lib/circuit-scene.ts';import {createCircuitRun} from '/src/lib/circuit-run.ts';import {SPEEDWAY_COURSE as course} from '/src/lib/speedway-course.ts';
 const scene=createCircuitScene(document.querySelector('#view'),document.querySelector('#stage'),course),run=createCircuitRun(course);
 window.drawAt=s=>{run.player.distance=s;run.player.offset=0;run.player.heading=course.sample(s).heading;run.player.speed=90;run.cars.filter(c=>c.id!==0).forEach((c,i)=>{c.distance=s+35+i*35;c.offset=[-3.4,0,3.4][i%3];c.heading=course.sample(c.distance).heading;});scene.draw(run);};window.drawAt(20);document.body.dataset.ready='true';
 </script></body></html>`}));
 await page.goto('/speedway-scene-fixture/');await expect(page.locator('body')).toHaveAttribute('data-ready','true',{timeout:45000});
 await page.screenshot({path:info.outputPath('speedway-grid.png')});
 await page.evaluate(()=>((window as any).drawAt)(650));await page.screenshot({path:info.outputPath('speedway-banked-turn.png')});expect(errors).toEqual([]);
});
