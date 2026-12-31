import {closeGameSettings,openGameSettings} from './game-settings';
import {test,expect} from './fixtures';
test('Space pauses without leaving fullscreen; Continue counts down three seconds with the race frozen',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell'),count=page.locator('#race-countdown');await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 if(info.project.name==='desktop'){await page.locator('#race-hud-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('race-shell');}
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:20000}).toBeGreaterThan(20);await page.keyboard.up('ArrowUp');
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#race-overlay')).toBeVisible();
 if(info.project.name==='desktop')expect(await page.evaluate(()=>document.fullscreenElement?.id)).toBe('race-shell');
 const frozen={time:await shell.getAttribute('data-time-left'),distance:await page.locator('#race-distance').textContent(),speed:await page.locator('#race-speed').textContent(),radar:await page.locator('#race-radar').evaluate(el=>(el as HTMLCanvasElement).toDataURL())};
 // Native keyboard activation still belongs to focused menu controls, not the pause shortcut.
 await openGameSettings(page);await page.locator('#race-sound').focus();await page.keyboard.press('Space');await expect(page.locator('#race-sound')).not.toBeChecked();await expect(shell).toHaveAttribute('data-state','paused');
 await closeGameSettings(page);await page.locator('#race-start').focus();await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','countdown');await expect(count).toHaveText('3');
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(450);
 await expect(shell).toHaveAttribute('data-time-left',frozen.time!);await expect(page.locator('#race-distance')).toHaveText(frozen.distance!);await expect(page.locator('#race-speed')).toHaveText(frozen.speed!);
 expect(await page.locator('#race-radar').evaluate(el=>(el as HTMLCanvasElement).toDataURL())).toBe(frozen.radar);
 // Pausing again during the restart countdown begins a fresh 3–2–1 on the next Continue.
 await page.keyboard.press('Space');await page.keyboard.up('ArrowUp');await expect(shell).toHaveAttribute('data-state','paused');
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(count).toHaveText('3');
 await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});await expect.poll(async()=>Number(await shell.getAttribute('data-time-left')),{timeout:15000}).toBeLessThan(Number(frozen.time));
 expect(errors).toEqual([]);
});
