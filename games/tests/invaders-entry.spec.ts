import {test,expect} from './fixtures';
const key='jacktools-invaders-entry-v1';
test.beforeEach(async({context})=>{
 await context.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
});
async function accept(page:import('@playwright/test').Page){
 for(const input of await page.locator('#invaders-entry input').all())await input.check();
 await page.locator('#invaders-confirm').click();
}
test('Invaders shares the Racer gate: in-game documents, persistent switches, withdrawal, Escape protection and info return',async({page},info)=>{
 test.setTimeout(120000);await page.goto('/de/jackinvaders/');
 const shell=page.locator('#classic-shell'),dialog=page.locator('#invaders-entry');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(dialog).toBeVisible();await expect(page.locator('#invaders-entry-title')).toBeFocused();
 await expect(shell.locator('#invaders-entry.race-entry-dialog')).toHaveCount(1);
 await expect(dialog.getByRole('switch')).toHaveCount(3);
 await expect(dialog.locator('#invaders-entry-back')).toHaveAttribute('href','/de/jackinvaders-info/');
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await dialog.locator('input[name=age]').check();await dialog.locator('input[name=terms]').check();await expect(page.locator('#invaders-confirm')).toBeDisabled();
 await dialog.locator('input[name=privacy]').check();await page.locator('#invaders-confirm').click();
 await expect(dialog).toBeHidden();await expect(shell).toHaveAttribute('data-state','ready');
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('accepted-2026-12-26');
 await expect(page.locator('#classic-overlay .classic-docs a')).toHaveCount(3);
 await expect(page.locator('main > .classic-docs')).toHaveCount(0);
 for(const doc of ['privacy','terms','usage']){
  const link=shell.locator('.classic-docs a[href="/de/jackinvaders-'+doc+'/"]');
  await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel','noopener');
 }
 await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await expect(dialog).toBeHidden();
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#classic-pause').click();
 if(info.project.name==='desktop'){await page.locator('#classic-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('classic-shell');}
 await page.locator('#classic-review').click();
 await expect(dialog.locator('input:checked')).toHaveCount(3);await expect(page.locator('#invaders-revoke')).toBeVisible();
 // A single missing confirmation immediately invalidates saved access and cannot be bypassed.
 await dialog.locator('input[name=privacy]').uncheck();await expect(page.locator('#invaders-confirm')).toBeDisabled();
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 await expect(shell).toHaveAttribute('data-state','paused');await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await dialog.evaluate(el=>{const e=new Event('cancel',{cancelable:true});el.dispatchEvent(e);if(!e.defaultPrevented)(el as HTMLDialogElement).close();});await expect(dialog).toBeVisible();
 await accept(page);await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#classic-review').click();await page.locator('#invaders-revoke').click();
 await expect(dialog.locator('input:checked')).toHaveCount(0);await expect(page.locator('#invaders-confirm')).toBeDisabled();
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await dialog.screenshot({path:info.outputPath('invaders-confirmations.png')});
 await page.locator('#invaders-entry-back').click();await expect(page).toHaveURL('/de/jackinvaders-info/');
});
test('blocked storage keeps Invaders playable for this page and explains why confirmations cannot be remembered',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('blocked','SecurityError');};});
 await page.goto('/de/jackinvaders/');await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await accept(page);await expect(page.locator('#invaders-entry')).toBeHidden();
 await page.locator('#classic-review').click();await expect(page.locator('#invaders-entry-save-status')).toContainText('blockiert');
 await page.locator('#invaders-confirm').click();await page.locator('#classic-start').click();await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','playing');
 await page.reload();await expect(page.locator('#invaders-entry')).toBeVisible();
});
test('existing Invaders confirmations survive the shared gate; withdrawal in another tab invalidates only Invaders',async({page,context})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{
  localStorage.setItem('jacktools-invaders-entry-v1','accepted-2026-12-26');
  localStorage.setItem('jacktools.racer.entry-confirmation.v1',JSON.stringify({revision:'2026-12-26.1',confirmed:true}));
 });
 await page.goto('/en/jackinvaders/');await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#invaders-entry')).toBeHidden();
 const other=await context.newPage();await other.goto('/en/jackinvaders/');
 await expect(other.locator('#classic-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await expect(other.locator('#invaders-entry')).toBeHidden();
 await other.locator('#classic-review').click();await other.locator('#invaders-revoke').click();
 await expect(page.locator('#invaders-entry')).toBeVisible();await expect(page.locator('#invaders-entry input:checked')).toHaveCount(0);
 await expect(other.locator('#invaders-entry')).toBeVisible();
 expect(await other.evaluate(()=>localStorage.getItem('jacktools.racer.entry-confirmation.v1'))).not.toBeNull();
 await other.close();
});
