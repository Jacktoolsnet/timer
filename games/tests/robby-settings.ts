import {expect,type Page} from '@playwright/test';

/** Preferences are reachable only through the header gear, including while paused. */
export async function setRobbyAudio(page:Page,values:{sound?:boolean;music?:boolean}){
 const dialog=page.locator('#game-audio-settings');
 await page.locator('[data-game-settings-open]').click();await expect(dialog).toBeVisible();
 for(const [channel,enabled] of Object.entries(values))await dialog.locator('#robby-'+channel).setChecked(enabled!);
 await dialog.locator('.game-audio-done').click();await expect(dialog).toBeHidden();
}
export async function setRobbyPublication(page:Page,value:'ask'|'always'|'never'){
 const dialog=page.locator('#game-audio-settings');
 await page.locator('[data-game-settings-open]').click();await expect(dialog).toBeVisible();
 await dialog.locator(`[data-publication-value="${value}"]`).click();
 await dialog.locator('.game-audio-done').click();await expect(dialog).toBeHidden();
}
