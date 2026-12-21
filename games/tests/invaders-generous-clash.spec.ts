import {test,expect} from '@playwright/test';
test('grazing opposing beams disappear into a visible energy pulse',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();const body=source.replace('export function newClassic(', 'function clashOriginalNew(').replace('export function stepClassic(', 'function clashOriginalStep(');
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=clashOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=999;s.shields=[];s.aliens=[{...s.aliens[0],x:12,z:-18}];s.bolts=[{id:1000,x:0,z:.6,friendly:true},{id:1001,x:.7,z:-1.6,friendly:false}];return s;}\nexport function stepClassic(s,input,dt){if(s.clashImpacts.length&&s.clashImpacts[0].life<.3)return;clashOriginalStep(s,input,dt);}\n`});
 });
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-clash-impacts','1');await expect(shell).toHaveAttribute('data-lives','3');await expect(page.locator('#classic-score')).toHaveText('000000');
 await page.locator('#classic-stage').screenshot({path:info.outputPath('neutralisation.png')});await page.locator('#classic-pause').click();expect(errors).toEqual([]);
});
