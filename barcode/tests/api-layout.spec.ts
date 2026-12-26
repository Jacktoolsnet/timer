import {test,expect} from '@playwright/test';

test('API introduction is centered without centering the reference content',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/usage/`);
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:900});
   await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
   const intro=page.locator('.api-docs-intro');
   await expect(intro).toBeVisible();
   const mainBox=(await page.locator('main').boundingBox())!;
   const introBox=(await intro.boundingBox())!;
   expect(Math.abs(introBox.x+introBox.width/2-mainBox.x-mainBox.width/2)).toBeLessThan(1);
   for(const selector of ['h1','p']){
    for(const element of await intro.locator(selector).all()) await expect(element).toHaveCSS('text-align','center');
   }
   await expect(intro.locator('.eyebrow')).toHaveCSS('justify-content','center');
   expect(await page.locator('.api-docs').evaluate(element=>getComputedStyle(element).textAlign)).not.toBe('center');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});
