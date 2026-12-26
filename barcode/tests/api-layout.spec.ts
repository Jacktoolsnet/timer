import {test,expect} from '@playwright/test';

test('API introduction is left-aligned like the Company homepage without a brand eyebrow',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/usage/`);
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:900});
   await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
   const intro=page.locator('.api-docs-intro');
   await expect(intro).toBeVisible();await expect(intro.locator('.eyebrow')).toHaveCount(0);
   const mainBox=(await page.locator('main').boundingBox())!,introBox=(await intro.boundingBox())!;
   expect(Math.abs(introBox.x-mainBox.x)).toBeLessThan(1);
   for(const selector of ['h1','p']){
    for(const element of await intro.locator(selector).all()){
     await expect(element).toHaveCSS('text-align','left');
     expect(Math.abs((await element.boundingBox())!.x-mainBox.x)).toBeLessThan(1);
    }
   }
   expect(await page.locator('.api-docs').evaluate(element=>getComputedStyle(element).textAlign)).not.toBe('center');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});

test('home, formats, QR assistants and scanner share left-aligned introductions across languages and styles',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 for(const lang of ['de','en','es','fr'])for(const route of ['','qrcode','code128','epc','wifi','vcard','email','phone','read']){
  await page.goto(`/${lang}/${route?route+'/':''}`);
  const intro=page.locator('.barcode-intro');await expect(intro).toBeVisible();
  await expect(intro.locator('.eyebrow')).toHaveCount(0);await expect(page.locator('h1')).toHaveCount(1);
  for(const [index,width] of [1440,820,390,320].entries()){
   await page.setViewportSize({width,height:900});
   await page.evaluate(style=>{document.documentElement.dataset.style=style;document.documentElement.style.setProperty('--font-scale','1.3');},['technical','warm','minimal','soft'][index]);
   const main=(await page.locator('main').boundingBox())!;
   for(const element of [intro,intro.locator('h1'),intro.locator('p')]){
    await expect(element).toHaveCSS('text-align','left');expect(Math.abs((await element.boundingBox())!.x-main.x)).toBeLessThan(1);
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});
