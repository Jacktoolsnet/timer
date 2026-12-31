import {test,expect} from './fixtures';
for(const reduced of [false,true])test('automatic recap, mood transition and non-repeating wave cue'+(reduced?' with reduced motion':''),async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));if(reduced)await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text(),body=source.replace('export function newClassic(', 'function recapOriginalNew(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=recapOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=999;s.shields=[];s.aliens=[{id:999,col:0,row:3,x:0,z:12,hp:1,value:10}];s.kills=31;s.shots=63;s.score=550;s.waveStats={shots:63,hits:31,intercepted:2,scoreStart:0};return s;}\n`});
 });
 await page.goto('/de/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 const shell=page.locator('#classic-shell'),canvas=page.locator('#classic-canvas');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('[data-game-settings-open]').click();await page.locator('#game-audio-settings #classic-auto').check();await page.locator('#game-audio-settings .game-audio-done').click();await page.locator('#classic-start').click();
 await expect(shell).toHaveAttribute('data-state','wave-clear',{timeout:15000});await expect(shell).toHaveAttribute('data-wave-cue-count','1');
 await expect(page.locator('#classic-wave-banner')).toBeVisible();await expect(page.locator('#classic-wave-points')).toHaveText('660');await expect(page.locator('#classic-wave-accuracy')).toHaveText('50 %');await expect(page.locator('#classic-wave-intercepted')).toHaveText('2');
 await page.locator('#classic-pause').click();const blend=await canvas.getAttribute('data-mood-blend');await page.waitForTimeout(500);await expect(canvas).toHaveAttribute('data-mood-blend',blend!);await expect(page.locator('#classic-wave-banner')).toBeHidden();
 await page.locator('#classic-start').click();await expect(page.locator('#classic-wave-banner')).toBeVisible({timeout:15000});await expect(shell).toHaveAttribute('data-wave-cue-count','1');await page.locator('#classic-stage').screenshot({path:info.outputPath(reduced?'recap-reduced.png':'recap.png')});
 await expect(shell).toHaveAttribute('data-wave','2',{timeout:20000});await expect(page.locator('#classic-wave-banner')).toBeHidden();await expect(canvas).toHaveAttribute('data-wave-mood','violet-dusk');await expect(shell).toHaveAttribute('data-wave-cue-count','2');
 await page.locator('#classic-pause').click();await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:15000});await expect(shell).toHaveAttribute('data-wave-cue-count','2');
 await page.locator('#classic-stage').screenshot({path:info.outputPath('wave-two.png')});await page.locator('#classic-pause').click();expect(errors).toEqual([]);
});
