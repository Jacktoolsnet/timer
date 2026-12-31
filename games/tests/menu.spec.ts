import {closeGameSettings,openGameSettings} from './game-settings';
import {test,expect} from './fixtures';
test('neon menu keeps large driving actions and moves every preference into the gear dialog',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell'),overlay=page.locator('#race-overlay');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const id of ['race-start','race-restart']){await expect(overlay.locator('#'+id)).toBeVisible();await expect(overlay.locator('#'+id+' svg')).toHaveCount(1);}
 await expect(overlay.locator('[role=switch],.race-menu-toggle,.race-key-grid,.race-control-choice')).toHaveCount(0);
 const settings=await openGameSettings(page);await expect(settings.locator('#race-sound')).toBeChecked();await settings.locator('#race-sound').uncheck();await expect(settings.locator('#race-sound')).toBeEnabled();
 await closeGameSettings(page);await expect(shell).toHaveAttribute('data-state','ready');
 await page.screenshot({path:info.outputPath('start-menu.png'),animations:'disabled'});
 await page.locator('#race-start').click();await expect(overlay).toBeHidden();await page.locator('#race-pause').click();
 await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#race-start')).toContainText('Weiterfahren');
 const time=await shell.getAttribute('data-time-left');await openGameSettings(page);await settings.locator('#race-music').uncheck();await expect(settings.locator('#race-music')).toBeEnabled();await closeGameSettings(page);
 await expect(shell).toHaveAttribute('data-time-left',time!);await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#race-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#race-distance')).toHaveText('0.00 km');
 expect(errors).toEqual([]);
});
