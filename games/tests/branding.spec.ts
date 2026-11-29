import {test,expect} from '@playwright/test';
test('legacy bookmarks redirect to the renamed game and catalogue uses the new identity',async({page})=>{
 test.setTimeout(90000);
 await page.goto('/de/neon-apex/?from=bookmark#race-stage');
 await expect(page).toHaveURL(/\/de\/neon-racer\/\?from=bookmark#race-stage$/);
 await expect(page).toHaveTitle(/JackTools Neon Racer/);
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://games.jacktools.net/de/neon-racer/');
 await page.goto('/de/');
 await expect(page.locator('.game-tile h3 .racer-brand')).toHaveAttribute('aria-label','JackTools Neon Racer');
 await expect(page.locator('.game-launch')).toHaveAttribute('href','/de/neon-racer/');
 await expect(page.locator('.game-tile figure img')).toHaveAttribute('src','/images/neon-racer-concept.png');
});
