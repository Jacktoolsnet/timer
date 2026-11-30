import {test as base,expect} from '@playwright/test';
// Existing driving tests explicitly complete the new entry step. No production
// bypass, persistent acknowledgement or fake age/consent flag is introduced.
export const test=base.extend({page:async({page},use)=>{
 await page.addLocatorHandler(page.locator('#race-entry-dialog'),async()=>{
  for(const name of ['age','terms','privacy'])await page.locator(`#race-entry-form input[name=${name}]`).check();
  await page.locator('#race-entry-confirm').click();
 });
 await use(page);
}});
export {expect};
