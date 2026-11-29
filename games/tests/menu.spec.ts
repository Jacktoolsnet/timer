import {test,expect} from '@playwright/test';
test('neon overlay owns all settings and pauses safely before changing them',async({page},testInfo)=>{
 test.setTimeout(90000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/de/neon-racer/');
 const shell=page.locator('#race-shell'),overlay=page.locator('#race-overlay');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 await expect(page.locator('.race-toolbar')).toHaveCount(0);
 for(const id of ['race-start','race-restart','race-sound','race-music','race-fullscreen']){
  const button=overlay.locator('#'+id);await expect(button).toBeVisible();await expect(button.locator('svg')).toHaveCount(1);
 }
 await expect(page.locator('#race-pause')).toBeHidden();
 await expect(page.locator('h1 .racer-brand')).toHaveAttribute('aria-label','JackTools Neon Racer');
 await expect(overlay.locator('.racer-brand-maker')).toHaveText('JackTools');
 await expect(overlay.locator('.racer-brand-mark')).toBeVisible();
 expect(await overlay.locator('.racer-brand-mark').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 await expect(overlay.locator('.racer-brand-name')).toHaveText('Neon Racer');
 await page.locator('#race-sound').click();await expect(page.locator('#race-sound')).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#race-sound svg')).toBeVisible();
 await page.locator('#race-sound').click();
 await page.locator('#race-stage').screenshot({path:testInfo.outputPath('start-menu.png')});
 await page.locator('#race-start').click();await expect(overlay).toBeHidden();
 await expect(page.locator('#race-pause')).toBeVisible();
 await page.locator('#race-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await expect(page.locator('#race-start')).toBeFocused();await expect(page.locator('#race-start')).toContainText('Weiterfahren');
 await expect(page.locator('.touch-driving')).toBeHidden();
 const time=await shell.getAttribute('data-time-left');
 await page.locator('#race-music').click();await expect(page.locator('#race-music')).toHaveAttribute('aria-pressed','false');
 await page.waitForTimeout(250);await expect(shell).toHaveAttribute('data-time-left',time!);
 await page.locator('#race-stage').screenshot({path:testInfo.outputPath('pause-menu.png')});
 await page.locator('#race-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(overlay).toBeHidden();await expect(page.locator('#race-distance')).toHaveText('0.00 km');
 await expect(page.locator('#race-time')).toHaveText('45 s');
 await page.keyboard.press('Escape');await expect(overlay).toBeVisible();
 await expect(page.locator('#race-start svg')).toBeVisible();
 expect(errors).toEqual([]);
});
