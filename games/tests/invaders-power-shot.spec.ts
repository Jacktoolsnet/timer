import {test,expect} from './fixtures';
for(const kind of ['double','shield','repair'] as const)test('shooting collects a distant '+kind+' capsule before it reaches the turret',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text(),body=source.replace('export function newClassic(', 'function shotPowerOriginalNew(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=shotPowerOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=99;s.powerDropMade=true;s.pickups=[{id:9999,kind:'${kind}',x:0,z:-6}];${kind==='repair'?'s.lives=2;s.hits=1;':''}return s;}\n`});
 });
 await page.goto('/de/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('[data-game-settings-open]').click();await page.locator('#game-audio-settings #classic-auto').check();await page.locator('#game-audio-settings .game-audio-done').click();await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await expect(shell).toHaveAttribute('data-power-collected','1');await page.locator('#classic-pause').click();
 // A capsule starting at -6 needs over three seconds to reach the player rail.
 // A real fired beam must instead activate it near the back of the battlefield.
 const time=Number(await shell.getAttribute('data-time'));expect(time).toBeLessThan(1.3);expect(-6+time*7.5).toBeLessThan(5);await expect(shell).toHaveAttribute('data-x','0');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-pickups','');await expect(page.locator('#classic-score')).toHaveText('000000');
 if(kind==='double')expect(Number(await shell.getAttribute('data-double-time'))).toBeGreaterThan(7);
 if(kind==='shield'){await expect(shell).toHaveAttribute('data-power-shield','true');await expect(page.locator('#classic-lives [data-shielded=true]')).toHaveCount(1);await expect(shell).toHaveAttribute('data-lives','3');}
 if(kind==='repair'){await expect(shell).toHaveAttribute('data-repairs','1');await expect(shell).toHaveAttribute('data-lives','3');}
 expect(errors).toEqual([]);await page.locator('#classic-stage').screenshot({path:info.outputPath(kind+'-shot-collected.png')});
});
