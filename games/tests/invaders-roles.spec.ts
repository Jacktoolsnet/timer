import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));});
async function roleFixture(page:import('@playwright/test').Page,freeze:boolean){
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const body=source.replace('export function newClassic(', 'function roleOriginalNew(').replace('export function stepClassic(', 'function roleOriginalStep(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=roleOriginalNew(seed);s.wave=3;s.shields=[];s.march=s.enemyFire=s.ufoDelay=99;const scout={...s.aliens.find(a=>a.row===3),col:1,x:-5.5,z:-8.7},gunner={...s.aliens.find(a=>a.row===1),col:3,x:0,z:-8.7,charge:.5},armour={...s.aliens.find(a=>a.row===0),col:5,x:5.5,z:-8.7,hp:2};s.aliens=[scout,gunner,armour];return s;}export function stepClassic(s,input,dt){if(${freeze}&&s.time>=.2)return;roleOriginalStep(s,input,dt);}\n`});
 });
}
async function start(page:import('@playwright/test').Page){
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#classic-overlay [data-enemy-role]')).toHaveCount(3);
 await page.locator('#classic-start').click();await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','playing');
}
test('three original role silhouettes and charge tell render in cockpit and map',async({page},info)=>{
 test.setTimeout(120000);await roleFixture(page,true);await start(page);
 const canvas=page.locator('#classic-canvas');await expect(canvas).toHaveAttribute('data-enemy-roles','scout,gunner,armored');await expect(canvas).toHaveAttribute('data-charging-enemies','1');await expect(canvas).toHaveAttribute('data-heavy-bolts','0');
 await page.locator('#classic-stage').screenshot({path:info.outputPath('enemy-roles.png')});
 await page.locator('#classic-pause').click();await page.locator('.classic-help summary').filter({hasText:'Kenne deine Gegner'}).click();await expect(page.locator('#classic-overlay [data-enemy-role=gunner]')).toContainText('Doppelschuss');
});
test('a visibly charged gunner releases a bounded gold double shot without changing movement controls',async({page},info)=>{
 test.setTimeout(120000);await roleFixture(page,false);await start(page);
 await expect(page.locator('#classic-canvas')).toHaveAttribute('data-heavy-bolts','2');
 await page.locator('#classic-stage').screenshot({path:info.outputPath('gunner-double-shot.png')});
 await page.locator('#classic-pause').click();await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','paused');
});
