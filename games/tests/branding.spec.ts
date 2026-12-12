import {test,expect} from './fixtures';
test('legacy bookmarks redirect to the renamed game and catalogue uses the new identity',async({page})=>{
 test.setTimeout(90000);
 for(const old of ['neon-apex','neon-racer']){
  await page.goto('/de/'+old+'/?from=bookmark#race-stage');
  await expect(page).toHaveURL(/\/de\/jacktools-racer\/\?from=bookmark#race-stage$/);
  await expect(page).toHaveTitle(/JackTools Racer/);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://games.jacktools.net/de/jacktools-racer/');
 }
 await page.goto('/de/');
 await expect(page.locator('.game-tile h3 .racer-brand')).toHaveAttribute('aria-label','JackTools Racer');
 await expect(page.locator('.game-launch').first()).toHaveAttribute('href','/de/jacktools-racer-modes/');
 await expect(page.locator('.game-tile figure img').first()).toHaveAttribute('src','/images/jacktools-racer-concept.png');
});
