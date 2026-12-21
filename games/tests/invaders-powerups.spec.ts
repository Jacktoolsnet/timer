import {test,expect} from '@playwright/test';
for(const kind of ['double','shield','repair'] as const)test('rare '+kind+' supply catches in the real cockpit, pauses and resets',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const body=source.replace('export function newClassic(', 'function powerOriginalNew(').replace('export function stepClassic(', 'function powerOriginalStep(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=powerOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=99;s.powerDropMade=true;s.pickups=[{id:9999,kind:'${kind}',x:0,z:-6}];${kind==='repair'?'s.lives=2;s.hits=1;':''}return s;}export function stepClassic(s,input,dt){powerOriginalStep(s,input,dt);if(s.powerCollected&&!s.testCollectedAt)s.testCollectedAt=s.time;if('${kind}'==='shield'&&s.testCollectedAt&&s.time-s.testCollectedAt>1&&!s.testShieldFired){s.testShieldFired=true;s.bolts.push({id:s.id++,x:s.x,z:16.3,friendly:false});}}\n`});
 });
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('[data-power-guide]')).toHaveCount(3);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await expect(page.locator('#classic-canvas')).toHaveAttribute('data-pickups',kind);await expect(page.locator('#classic-supply')).toBeVisible();
 await page.locator('#classic-stage').screenshot({path:info.outputPath(kind+'-incoming.png')});
 await expect(shell).toHaveAttribute('data-power-collected','1');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-pickups','');
 if(kind==='double'){
  await expect(page.locator('[data-power=double]')).toBeVisible();await page.locator('#classic-stage').focus();await page.keyboard.down('Space');await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThanOrEqual(2);await page.keyboard.up('Space');
 }
 if(kind==='shield'){await expect(shell).toHaveAttribute('data-shield-blocks','1');await expect(shell).toHaveAttribute('data-power-shield','false');await expect(shell).toHaveAttribute('data-lives','3');await expect(page.locator('#classic-damage')).toHaveAttribute('data-level','0');}
 if(kind==='repair'){await expect(shell).toHaveAttribute('data-repairs','1');await expect(shell).toHaveAttribute('data-lives','3');await expect(page.locator('#classic-damage')).toHaveAttribute('data-level','0');}
 await page.locator('#classic-pause').click();await expect(shell).toHaveAttribute('data-state','paused');const time=await shell.getAttribute('data-time'),duration=await shell.getAttribute('data-double-time');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-time',time!);await expect(shell).toHaveAttribute('data-double-time',duration!);
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-double-time',duration!);await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#classic-pause').click();await page.locator('#classic-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-power-collected','0');await expect(shell).toHaveAttribute('data-double-time','0');await expect(shell).toHaveAttribute('data-power-shield','false');expect(errors).toEqual([]);
});
