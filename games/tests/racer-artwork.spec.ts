import {test,expect} from './fixtures';
test('current Future Racer assets load and remain legible on the catalogue in both themes',async({page},info)=>{
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 await page.goto('/de/');
 const hero=page.locator('.game-tile figure img').first();
 await expect(hero).toBeVisible();
 await expect.poll(()=>hero.evaluate(el=>{const img=el as HTMLImageElement;return img.complete&&img.naturalWidth===1672&&img.naturalHeight===941;})).toBe(true);
 const mark=page.locator('.game-tile .racer-brand-mark');
 await expect.poll(()=>mark.evaluate(el=>{const img=el as HTMLImageElement;return img.complete&&img.naturalWidth>0;})).toBe(true);
 const empty=page.locator('[data-leaderboard-empty]');await expect(empty).toBeVisible();
 await expect(empty.locator('svg [id]')).toHaveCount(0);
 for(const theme of ['light','dark']){
  await page.locator('html').evaluate((el,theme)=>el.setAttribute('data-theme',theme),theme);
  const badge=await mark.evaluate(el=>{const style=getComputedStyle(el);return {background:style.backgroundImage,padding:parseFloat(style.paddingLeft),radius:parseFloat(style.borderRadius)};});
  expect(badge.background).toContain('linear-gradient');expect(badge.padding).toBeGreaterThanOrEqual(4);expect(badge.radius).toBeGreaterThan(0);
  await page.locator('.game-tile').first().screenshot({path:info.outputPath('racer-tile-'+theme+'.png')});
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('garage sketches show the actual current vehicle identities and load on both card states',async({page},info)=>{
 test.setTimeout(90000);
 await page.goto('/de/jacktools-racer-modes/');await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();
 const car=page.locator('[data-vehicle-id=future-racer]'),bike=page.locator('[data-vehicle-id=future-bike]');
 await expect(car.locator('img')).toHaveAttribute('src','/images/jacktools-racer-mark.svg');
 await expect(bike.locator('img')).toHaveAttribute('src','/images/jacktools-future-bike-mark.svg');
 for(const card of [car,bike]){
  const art=card.locator('img');await expect(art).toHaveAttribute('alt','');await expect(art).toHaveAttribute('aria-hidden','true');
  await expect.poll(()=>art.evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);
  expect(await card.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 await page.locator('.garage-catalog').screenshot({path:info.outputPath('garage-sketches-car.png')});
 await bike.click();await expect(bike).toHaveAttribute('aria-pressed','true');await page.locator('.garage-catalog').screenshot({path:info.outputPath('garage-sketches-bike.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
