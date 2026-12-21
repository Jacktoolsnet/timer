import {test,expect} from '@playwright/test';
test('current heart is shielded without adding a life; absorption, repair and damage update the same three slots',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text(),body=source.replace('export function newClassic(', 'function heartsOriginalNew(').replace('export function stepClassic(', 'function heartsOriginalStep(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=heartsOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=99;s.lives=2;s.hits=1;s.powerShield=true;return s;}export function stepClassic(s,input,dt){heartsOriginalStep(s,input,dt);if(input.move>0&&!s.hudShieldTest){s.hudShieldTest=true;s.bolts.push({id:s.id++,x:s.x,z:17.4,friendly:false});}if(input.fire&&s.shieldBlocks&&!s.hudRepairTest){s.hudRepairTest=true;s.pickups=[{id:s.id++,x:s.x,z:16.5,kind:'repair'}];}if(input.move<0&&s.repairs&&!s.hudDamageTest&&s.invulnerable===0){s.hudDamageTest=true;s.bolts.push({id:s.id++,x:s.x,z:17.4,friendly:false});}}\n`});
 });
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell'),hearts=page.locator('#classic-lives');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(hearts.locator('[data-life-slot]')).toHaveCount(3);await expect(hearts.locator('[data-alive=true]')).toHaveCount(2);await expect(hearts.locator('[data-shielded=true]')).toHaveCount(1);await expect(hearts.locator('[data-life-slot="1"]')).toHaveAttribute('data-shielded','true');await expect(hearts).toHaveAccessibleName('Leben: 2 · Aktuelles Leben durch Schild geschützt');
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');await page.locator('#classic-stage').screenshot({path:info.outputPath('shielded-current-heart.png')});
 const bounds=await hearts.boundingBox(),pause=await page.locator('#classic-pause').boundingBox(),stage=await page.locator('#classic-stage').boundingBox();expect(bounds!.x+bounds!.width).toBeLessThan(pause!.x);expect(bounds!.y+bounds!.height-stage!.y).toBeLessThan(74);
 await page.locator('#classic-stage').focus();await page.keyboard.down('ArrowRight');await expect(shell).toHaveAttribute('data-shield-blocks','1');await page.keyboard.up('ArrowRight');await expect(hearts.locator('[data-shielded=true]')).toHaveCount(0);await expect(hearts.locator('[data-alive=true]')).toHaveCount(2);await expect(hearts).toHaveAccessibleName('Leben: 2');
 await page.keyboard.down('Space');await expect(shell).toHaveAttribute('data-repairs','1');await page.keyboard.up('Space');await expect(hearts.locator('[data-alive=true]')).toHaveCount(3);
 await page.keyboard.down('ArrowLeft');await expect(shell).toHaveAttribute('data-lives','2');await page.keyboard.up('ArrowLeft');await expect(hearts.locator('[data-alive=true]')).toHaveCount(2);await expect(hearts.locator('[data-life-slot="2"]')).toHaveAttribute('data-alive','false');
 await page.locator('#classic-pause').click();expect(errors).toEqual([]);
});
