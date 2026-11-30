import {test,expect} from './fixtures';
test('lift-off slows by default; optional hold-speed keeps pace and survives restarts but not reloads',async({page})=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell'),hold=page.locator('#race-hold-speed');await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 await page.locator('#race-options summary').click();await expect(hold).toHaveAttribute('aria-pressed','false');await expect(hold).toContainText('Tempo halten: aus');expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);
 await hold.click();await expect(hold).toHaveAttribute('aria-pressed','true');await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:20000}).toBeGreaterThan(35);await page.keyboard.up('ArrowUp');
 const attained=await page.locator('#race-speed').textContent();await page.waitForTimeout(650);await expect(page.locator('#race-speed')).toHaveText(attained!);
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await hold.click();await expect(hold).toHaveAttribute('aria-pressed','false');
 await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:15000}).toBeLessThan(Number(attained));
 await page.keyboard.press('Space');await hold.click();await page.locator('#race-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(hold).toHaveAttribute('aria-pressed','true');await expect(page.locator('#race-speed')).toHaveText('0');expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);
 await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});await page.locator('#race-options summary').click();await expect(hold).toHaveAttribute('aria-pressed','false');expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);expect(errors).toEqual([]);
});
