import {test,expect} from '@playwright/test';
test('full entry confirmation persists across reloads; withdrawal is stored and gates the next visit',async({page})=>{
 let tickets=0;
 await page.route('**/api/v1/games/racer/**',async route=>{
  if(route.request().url().includes('/tickets/')){tickets++;await route.fulfill({json:{ticket:'a'.repeat(64)}});}
  else await route.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell'),dialog=page.locator('#race-entry-dialog');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});await expect(dialog).toBeVisible();
 await expect(page.locator('#race-entry-title')).toBeFocused();
 const switches=dialog.getByRole('switch');await expect(switches).toHaveCount(3);
 await switches.first().focus();await page.keyboard.press('Space');await expect(switches.first()).toBeChecked();
 await page.keyboard.press('Space');await expect(switches.first()).not.toBeChecked();
 await switches.nth(0).check();await switches.nth(1).check();await expect(page.locator('#race-entry-confirm')).toBeDisabled();
 expect(await page.evaluate(()=>localStorage.getItem('jacktools.racer.entry-confirmation.v1'))).toBeNull();
 await switches.nth(2).check();await page.locator('#race-entry-confirm').click();
 await expect(dialog).not.toBeVisible();await expect(shell).toHaveAttribute('data-state','ready');expect(tickets).toBe(0);
 const marker=await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.racer.entry-confirmation.v1')!));
 expect(marker).toEqual({revision:'2026-12-02.2',confirmed:true});
 await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});await expect(dialog).not.toBeVisible();
 await page.locator('#race-privacy').click();await expect(dialog.locator('input:checked')).toHaveCount(3);
 await page.locator('#race-entry-revoke').click();await expect(dialog).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('jacktools.racer.entry-confirmation.v1'))).toBeNull();
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});await expect(dialog).toBeVisible();
 await expect(dialog.locator('input:checked')).toHaveCount(0);expect(tickets).toBe(0);
});
test('portal notices are general; game details remain separate in all four languages',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/usage/');await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('a[href="/'+lang+'/jacktools-racer-info/"]')).toBeVisible();
  await page.goto('/'+lang+'/jacktools-racer-info/');await expect(page.locator('.info-sections section')).toHaveCount(7);
 }
});
test('menu reopens entry dialog; withdrawal blocks resume until explicitly confirmed again',async({page})=>{
 await page.route('**/api/v1/games/racer/**',route=>route.fulfill({json:route.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.goto('/de/jacktools-racer/');const dialog=page.locator('#race-entry-dialog'),shell=page.locator('#race-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 const accept=async()=>{for(const input of await dialog.locator('input').all())await input.check();await page.locator('#race-entry-confirm').click();};
 await accept();await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state',/countdown|running/);
 await page.locator('#race-stage').focus();await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#race-privacy').click();await expect(dialog).toBeVisible();await expect(dialog.locator('input:checked')).toHaveCount(3);
 await expect(page.locator('#race-entry-revoke')).toBeVisible();
 await page.locator('#race-entry-title').focus();await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
 // Escape cannot dismiss even an unchanged, fully confirmed review.
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await dialog.evaluate(el=>{const event=new Event('cancel',{cancelable:true});el.dispatchEvent(event);if(!event.defaultPrevented)(el as HTMLDialogElement).close();});
 await expect(dialog).toBeVisible();
 await page.locator('#race-entry-confirm').click();await expect(dialog).not.toBeVisible();
 await page.locator('#race-privacy').click();await page.locator('#race-entry-revoke').click();
 await expect(dialog).toBeVisible();await expect(shell).toHaveAttribute('data-state','paused');
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await expect(dialog.locator('input:checked')).toHaveCount(0);await expect(page.locator('#race-entry-confirm')).toBeDisabled();
 await expect(shell).toHaveAttribute('data-state','paused');
 await accept();await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await page.locator('#race-stage').focus();await page.keyboard.press('Space');await page.locator('#race-privacy').click();
 // Turning off a single switch also invalidates the entry confirmation.
 await dialog.locator('input[name=privacy]').uncheck();await page.keyboard.press('Escape');
 await expect(dialog).toBeVisible();await expect(page.locator('#race-entry-confirm')).toBeDisabled();
 await page.locator('#race-entry-back').click();await expect(page).toHaveURL(/\/de\/jacktools-racer-info\/$/);
 await expect(page.getByRole('heading',{level:1})).toHaveText('JackTools Racer');
});

test('withdrawal in a second tab pauses the running game and reopens the entry dialog',async({page,context})=>{
 await context.route('**/api/v1/games/racer/**',route=>route.fulfill({json:route.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 for(const input of await page.locator('#race-entry-dialog input').all())await input.check();await page.locator('#race-entry-confirm').click();
 const other=await context.newPage();await other.goto('/de/jacktools-racer/');
 await expect(other.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});await expect(other.locator('#race-entry-dialog')).not.toBeVisible();
 await other.locator('#race-privacy').click();
 // Removing the marker from the other browser tab must invalidate this tab too.
 await other.locator('#race-entry-revoke').click();
 await expect(page.locator('#race-entry-dialog')).toBeVisible();await expect(page.locator('#race-entry-dialog input:checked')).toHaveCount(0);
 await expect(other.locator('#race-entry-dialog')).toBeVisible();
 await other.close();
});
test('unavailable storage never prevents a confirmed page from playing',async({page})=>{
 await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('blocked','SecurityError');};});
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 for(const input of await page.locator('#race-entry-dialog input').all())await input.check();await page.locator('#race-entry-confirm').click();
 await expect(page.locator('#race-entry-dialog')).not.toBeVisible();await page.locator('#race-privacy').click();
 await expect(page.locator('#race-entry-save-status')).toContainText('blockiert');
 await page.locator('#race-entry-confirm').click();await page.locator('#race-start').click();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state',/countdown|running/);
 await page.reload();await expect(page.locator('#race-entry-dialog')).toBeVisible();
});

test('previous portal confirmations require acknowledgement of the new game-specific documents',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('jacktools.racer.entry-confirmation.v1',JSON.stringify({revision:'2026-11-30.1',confirmed:true})));
 await page.goto('/de/jacktools-racer/');const dialog=page.locator('#race-entry-dialog');
 await expect(dialog).toBeVisible();await expect(dialog.locator('input:checked')).toHaveCount(0);
 await expect(dialog.locator('a[href="/de/jacktools-racer-terms/"]')).toBeVisible();
 await expect(dialog.locator('a[href="/de/jacktools-racer-privacy/"]')).toBeVisible();
 await expect(dialog.locator('a[href="/de/jacktools-racer-usage/"]')).toBeVisible();
});
