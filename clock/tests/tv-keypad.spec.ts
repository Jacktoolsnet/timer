import {test,expect} from '@playwright/test';

test('stream dialog uses a focused native numeric input without a custom keypad',async({page})=>{
 let submitted='';
 await page.route('**/api/v1/tv/**',route=>{
  if(route.request().url().endsWith('/claim/')){submitted=route.request().postDataJSON().code;return route.fulfill({contentType:'application/json',body:JSON.stringify({id:'test',senderToken:'a'.repeat(64),revision:1})});}
  return route.fulfill({contentType:'application/json',body:JSON.stringify({state:'pending',revision:1,acknowledged:0})});
 });
 await page.goto('/de/');await page.locator('#tv-open').click();
 await expect(page.locator('#tv-title')).toHaveText('Deine Uhr streamen');
 await expect(page.locator('#tv-pair-hint .tv-receiver-url')).toHaveText('clock.jacktools.net/stream');
 await expect(page.locator('#tv-pair-hint .tv-receiver-url')).toHaveAttribute('href','/stream/');
 await expect(page.locator('#tv-pair-hint .tv-receiver-url')).toHaveAttribute('target','_blank');
 await expect(page.locator('#tv-dialog .dialog-inner>p:not(#tv-status)')).toHaveCount(1);
 await expect(page.locator('#tv-pair-code')).toBeFocused();
 const input=page.locator('#tv-pair-code'),send=page.locator('#tv-send');await expect(send).toBeDisabled();await expect(input).toHaveAttribute('placeholder','Kopplungscode');await expect(input).toHaveAccessibleName('Kopplungscode');
 await expect(input).toHaveAttribute('inputmode','numeric');await expect(input).toHaveAttribute('enterkeyhint','go');
 await expect(page.locator('#tv-keypad')).toHaveCount(0);
 await input.fill('123');await page.keyboard.press('Backspace');await expect(input).toHaveValue('12');
 await input.fill('1234567');await expect(send).toBeDisabled();
 await input.fill('12a34 5678');await expect.poll(()=>submitted).toBe('12345678');await expect(page.locator('#tv-dialog')).toBeVisible();
 await expect(page.locator('#tv-display-size')).toBeFocused();
 await expect(page.locator('#tv-pair-hint')).toBeHidden();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('QR pairing hides the code field but still allows explicit sending',async({page})=>{
 let claims=0;
 await page.route('**/api/v1/tv/**',route=>{claims++;return route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({error:'invalid_pairing'})});});
 await page.goto('/de/pair/#tv='+'a'.repeat(64));await expect(page.locator('#tv-dialog')).toBeVisible();await expect(page.locator('#tv-code-entry')).toBeHidden();await expect(page.locator('#tv-send')).toBeEnabled();expect(claims).toBe(0);
 await page.locator('#tv-send').click();await expect(page.locator('#tv-code-entry')).toBeVisible();await expect(page.locator('#tv-send')).toBeDisabled();
});

test('a complete code pairs automatically; an invalid code keeps the dialog open',async({page})=>{
 let claims=0;await page.route('**/api/v1/tv/**',route=>{claims++;return route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({error:'invalid_pairing'})});});
 await page.goto('/de/');await page.locator('#tv-open').click();await page.locator('#tv-pair-code').fill('1234567');expect(claims).toBe(0);
 await page.locator('#tv-pair-code').press('End');await page.locator('#tv-pair-code').press('8');await expect.poll(()=>claims).toBe(1);await expect(page.locator('#tv-toast')).toContainText('Code ungültig');await expect(page.locator('#tv-dialog')).toBeVisible();
 await page.locator('#tv-pair-code').press('9');expect(claims).toBe(1);
});
