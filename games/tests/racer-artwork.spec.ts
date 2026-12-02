import {test,expect} from './fixtures';
test('current Future Racer assets load and remain legible on the catalogue in both themes',async({page},info)=>{
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 await page.goto('/de/');
 const hero=page.locator('.game-tile figure img');
 await expect(hero).toBeVisible();
 await expect.poll(()=>hero.evaluate(el=>{const img=el as HTMLImageElement;return img.complete&&img.naturalWidth===1672&&img.naturalHeight===941;})).toBe(true);
 const mark=page.locator('.game-tile .racer-brand-mark');
 await expect.poll(()=>mark.evaluate(el=>{const img=el as HTMLImageElement;return img.complete&&img.naturalWidth>0;})).toBe(true);
 const empty=page.locator('[data-leaderboard-empty]');await expect(empty).toBeVisible();
 await expect(empty.locator('svg [id]')).toHaveCount(0);
 for(const theme of ['light','dark']){
  await page.locator('html').evaluate((el,theme)=>el.setAttribute('data-theme',theme),theme);
  await page.locator('.game-tile').screenshot({path:info.outputPath('racer-tile-'+theme+'.png')});
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
