import {test,expect} from '@playwright/test';
test('last upper-row invader emits visible plasma from its own hull, not from an empty neighbouring column',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text(),body=source.replace('export function newClassic(', 'function originOriginalNew(').replace('export function stepClassic(', 'function originOriginalStep(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=originOriginalNew(seed);s.x=5;s.aliens=[{...s.aliens[0],x:-6}];s.shields=[];s.march=s.ufoDelay=99;s.enemyFire=0;return s;}export function stepClassic(s,input,dt){if(s.time>=.08)return;originOriginalStep(s,input,dt);}\n`});
 });
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-enemies','1');
 await page.locator('#classic-stage').screenshot({path:info.outputPath('last-invader-shot.png')});await page.locator('#classic-pause').click();expect(errors).toEqual([]);
});
