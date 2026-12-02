import {test,expect} from '@playwright/test';

for(const language of ['de','en','fr','es'])test(`star data credit is clearly styled as a link (${language})`,async({page})=>{
 await page.goto(`/${language}/`);
 await page.locator('[name=background]').evaluate(el=>{(el as HTMLSelectElement).value='seasonal';el.dispatchEvent(new Event('change',{bubbles:true}));});
 const link=page.locator('.seasonal-star-hint a');
 await expect(link).toBeVisible();await expect(link).toHaveAttribute('href','/licenses/stars.txt');
 await expect(link).toHaveCSS('text-decoration-line','underline');await expect(link).toHaveCSS('font-weight','650');
 await link.focus();await expect(link).toBeFocused();await expect(link).toHaveCSS('outline-style','solid');
});
