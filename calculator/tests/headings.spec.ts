import {test,expect} from '@playwright/test';
import {calculatorSeo} from '../src/lib/seo';
import {calculatorText} from '../src/lib/calculator-text';
const languages=['de','en','es','fr'] as const;
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});
for(const lang of languages){
 test('one H1 including hidden print markup; print title remains prominent: '+lang,async({page})=>{
  await page.goto('/'+lang+'/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.intro > h1')).toContainText(calculatorSeo[lang].heading);
  await expect(page.locator('#print-calculation')).toBeHidden();
  await expect(page.locator('h2#print-title')).toHaveCount(1);
  await page.evaluate(()=>{window.print=()=>{};});
  await page.locator('#value').fill('42');await page.locator('#add-step').click();await page.locator('#print').click();
  await expect(page.locator('#print-title')).toHaveText(calculatorText[lang].title);
  await expect(page.locator('#print-rows tr')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  await page.emulateMedia({media:'print'});
  await expect(page.locator('#print-title')).toBeVisible();await expect(page.locator('#print-title')).toHaveCSS('font-size','24px');
  await expect(page.locator('#print-result')).toHaveCSS('font-size','18px');
  await expect(page.locator('.intro')).toBeHidden();
 });
 test('static HTML has only one H1 without JavaScript: '+lang,async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false,baseURL});
  await context.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
  try{const page=await context.newPage();await page.goto('/'+lang+'/');await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('h1')).toContainText(calculatorSeo[lang].heading);await expect(page.locator('h2#print-title')).toHaveCount(1);}finally{await context.close();}
 });
}
test('English root fallback also has exactly one H1',async({page})=>{
 await page.goto('/');await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('h1')).toContainText(calculatorSeo.en.heading);
});
