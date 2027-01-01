import {test,expect} from '@playwright/test';
import {calculatorSeo} from '../src/lib/seo';
test.beforeEach(async({page})=>{await page.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());});
for(const lang of ['de','en','es','fr'] as const)test('function-first calculator search and visible intro: '+lang,async({page})=>{
 const copy=calculatorSeo[lang];await page.goto('/'+lang+'/');
 await expect(page).toHaveTitle(copy.title+' · JackTools.Net');
 await expect(page.locator('meta[name=description]')).toHaveAttribute('content',copy.description);
 await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',copy.title+' · JackTools.Net');
 await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content',copy.description);
 await expect(page.locator('.intro h1')).toHaveText(copy.title);await expect(page.locator('.intro-copy')).toHaveText(copy.description);
 await expect(page.locator('#calculator-app')).toBeVisible();await page.locator('#value').fill('42');await page.locator('#add-step').click();
 await expect(page.locator('#result')).toContainText('42');
});
