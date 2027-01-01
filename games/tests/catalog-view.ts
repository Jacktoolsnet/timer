import type {Page} from '@playwright/test';
/** Existing ranking tests explicitly opt into rankings; activity is now the default. */
export async function showCatalogRankings(page:Page){
 for(const button of await page.locator('[data-catalog-board] button[data-catalog-view=leaderboard]').all())await button.click();
}
