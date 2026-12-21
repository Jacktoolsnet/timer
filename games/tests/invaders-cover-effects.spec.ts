import {test,expect} from '@playwright/test';
test('boulder damage is readable at the actual cover surface on desktop and phone',async({page},info)=>{
 test.setTimeout(120000);
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 // Freeze only this test's simulation after a real first hit, so short-lived
 // surface effects can be inspected without adding any production debug hooks.
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const body=source.replace('export function newClassic(', 'function fixtureNewClassic(').replace('export function stepClassic(', 'function fixtureStepClassic(');
  expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nlet fixtureHit=false;export function newClassic(seed){const s=fixtureNewClassic(seed);s.x=-3.5;s.march=s.enemyFire=s.ufoDelay=99;return s;}export function stepClassic(s,input,dt){if(fixtureHit)return;fixtureStepClassic(s,input,dt);if(s.shieldHits>0){fixtureHit=true;document.documentElement.dataset.coverHit=String(s.coverImpacts.length);}}\n`});
 });
 await page.goto('/de/jackinvaders/');
 for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#classic-stage').focus();await page.keyboard.down('Space');
 await expect(page.locator('html')).toHaveAttribute('data-cover-hit','1');await page.keyboard.up('Space');
 await expect(shell).toHaveAttribute('data-lives','3');
 await page.locator('#classic-stage').screenshot({path:info.outputPath('cover-surface-impact.png')});
 await page.locator('#classic-pause').click();
});
