import {test,expect} from '@playwright/test';
for(const reduced of [false,true])test('double-shot module folds down/up and restores the single weapon'+(reduced?' without motion':''),async({page},info)=>{
 test.setTimeout(150000);if(reduced)await page.emulateMedia({reducedMotion:'reduce'});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text(),body=source.replace('export function newClassic(', 'function weaponOriginalNew(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=weaponOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=99;s.powerDropMade=true;s.pickups=[{id:9999,kind:'double',x:0,z:16.2}];return s;}\n`});
 });
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell'),canvas=page.locator('#classic-canvas');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await expect(canvas).toHaveAttribute('data-cannons','1');
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');await expect(canvas).toHaveAttribute('data-cannons','2');await expect(canvas).toHaveAttribute('data-weapon','double');await expect(canvas).toHaveAttribute('data-weapon-changing','false');await expect(canvas).toHaveAttribute('data-weapon-progress','1');
 await page.locator('#classic-stage').focus();await page.keyboard.down('Space');await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThanOrEqual(2);await page.keyboard.up('Space');await page.locator('#classic-stage').screenshot({path:info.outputPath(reduced?'twin-reduced.png':'twin-ion-cannon.png')});
 await page.locator('#classic-pause').click();const time=await shell.getAttribute('data-time');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-time',time!);await expect(canvas).toHaveAttribute('data-weapon-progress','1');
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(canvas).toHaveAttribute('data-weapon-progress','1');await expect(shell).toHaveAttribute('data-state','playing');
 await expect(canvas).toHaveAttribute('data-cannons','1',{timeout:30000});await expect(canvas).toHaveAttribute('data-weapon-changing','false');await expect(canvas).toHaveAttribute('data-weapon-progress','0');await expect(canvas).toHaveAttribute('data-weapon','single');await page.locator('#classic-stage').screenshot({path:info.outputPath(reduced?'single-reduced.png':'single-restored.png')});
 await page.locator('#classic-pause').click();expect(errors).toEqual([]);
});
