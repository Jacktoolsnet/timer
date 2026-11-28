import {test,expect} from '@playwright/test';

test('pairing errors appear above the modal as accessible dismissible toasts and auto-close',async({page})=>{
 await page.clock.install({time:new Date('2026-11-28T12:00:00Z')});
 await page.route('**/api/v1/tv/**',route=>route.fulfill({status:400,json:{error:'invalid_input'}}));
 await page.goto('/de/');await page.locator('#tv-open').click();
 await page.locator('#tv-pair-code').fill('12345678');
 const toast=page.locator('#tv-toast');
 await expect(toast).toBeVisible();await expect(toast.getByRole('alert')).toContainText('Verbindung nicht verfügbar');
 await expect(page.locator('#tv-dialog > #tv-toast')).toBeVisible();
 await expect(page.locator('#tv-status')).toBeEmpty();await expect(page.locator('#tv-dialog')).toBeVisible();
 await page.clock.fastForward(5100);await expect(toast).toBeHidden();
 await page.locator('#tv-pair-code').fill('12345679');await expect(toast).toBeVisible();
 await toast.getByRole('button',{name:'Schließen',exact:true}).click();await expect(toast).toBeHidden();
 await expect(page.locator('#tv-dialog')).toBeVisible();
});
