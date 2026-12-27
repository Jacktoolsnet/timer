import {test,expect} from '@playwright/test';

// The same server-rendered menu is used before play and when paused.
test.use({javaScriptEnabled:false});
const games=[
 {route:'jacktools-racer',prefix:'race',footer:'.race-menu-footer',privacy:'#race-privacy'},
 {route:'jacktools-racer-circuit',prefix:'circuit',footer:'.race-menu-footer',privacy:'#circuit-privacy'},
 {route:'jackinvaders',prefix:'classic',footer:'.classic-menu-links',privacy:'#classic-review'},
 {route:'jacktools-robby-quest',prefix:'robby',footer:'.robby-menu-footer',privacy:'#robby-review'},
];

for(const lang of ['de','en','es','fr'])test(`${lang}: pause menus omit the catalogue link but retain privacy and Racer mode selection`,async({page})=>{
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 for(const game of games){
  await page.goto(`/${lang}/${game.route}/`);
  const menu=page.locator(`#${game.prefix}-overlay`),footer=menu.locator(game.footer);
  await expect(menu.locator(`a[href="/${lang}/"]`)).toHaveCount(0);
  await expect(footer.locator(game.privacy)).toHaveCount(1);
  // Catalogue navigation outside the pause menu is intentionally unchanged.
  expect(await page.locator(`a[href="/${lang}/"]`).count()).toBeGreaterThan(0);
  if(game.prefix==='race'||game.prefix==='circuit'){
   await expect(footer.locator(`#${game.prefix}-change-mode`)).toHaveAttribute('href',`/${lang}/jacktools-racer-modes/`);
  }else{
   await expect(footer.locator(':scope > *')).toHaveCount(1);
   const widths=await footer.evaluate(el=>({footer:el.clientWidth,button:el.querySelector('button')!.getBoundingClientRect().width}));
   expect(Math.abs(widths.footer-widths.button)).toBeLessThanOrEqual(1);
  }
 }
});
