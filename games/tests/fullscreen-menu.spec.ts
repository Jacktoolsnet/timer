import {test,expect} from './fixtures';

const games=[
 {route:'jacktools-racer',header:'.race-hud-actions',control:'#race-hud-fullscreen'},
 {route:'jacktools-racer-circuit',header:'.race-hud-actions',control:'#circuit-hud-fullscreen'},
 {route:'jacktools-racer-speedway',header:'.race-hud-actions',control:'#circuit-hud-fullscreen'},
 {route:'jackinvaders',header:'.classic-hud-actions',control:'#classic-hud-fullscreen'},
 {route:'jacktools-robby-quest',header:'.robby-hud-actions',control:'.robby-fullscreen'},
 {route:'jackdoku',header:'.doku-hud-actions',control:'[data-doku-fullscreen]'},
];

test.use({javaScriptEnabled:false});
for(const lang of ['de','en','es','fr'])test(lang+': all games keep fullscreen exclusively in the header',async({page})=>{
 for(const game of games){
  await page.goto('/'+lang+'/'+game.route+'/');
  const control=page.locator(game.control);
  await expect(control).toHaveCount(1);
  await expect(page.locator(game.header).locator(game.control)).toBeVisible();
  await expect(control).toHaveAttribute('aria-label',/\S/);
  await expect(control).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#race-fullscreen,#circuit-fullscreen,#classic-fullscreen')).toHaveCount(0);
  await expect(page.locator('.race-overlay,.robby-menu,.doku-menu').locator('[id*="fullscreen"],.robby-fullscreen,[data-doku-fullscreen]')).toHaveCount(0);
 }
});
