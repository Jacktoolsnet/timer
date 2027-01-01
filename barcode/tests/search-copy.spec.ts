import {test,expect} from '@playwright/test';
import {barcodeSeo} from '../src/lib/barcode-seo';
import {formatUse} from '../src/lib/format-information';
import {barcodeFormats} from '../../backend/src/barcode-catalog';
import {qrToolsText} from '../src/lib/qr-tools-text';
test.beforeEach(async({page})=>{await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());});
for(const lang of ['de','en','es','fr'] as const){
 for(const id of ['qrcode','ean13','code128','epc'])test('function-first barcode metadata and preserved use guidance: '+lang+'/'+id,async({page})=>{
  const format=barcodeFormats.find(f=>f.id===id);const copy=barcodeSeo(id,format?.name||'GiroCode',lang);
  await page.goto('/'+lang+'/'+id+'/');await expect(page).toHaveTitle(copy.title+' · JackTools.Net');
  await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('h1')).toHaveText(copy.title);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',copy.description);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content',copy.title+' · JackTools.Net');
  await expect(page.locator('.barcode-action-lead')).toHaveText(copy.lead);
  await expect(page.locator('[data-format-purpose]')).toHaveText(formatUse(id==='epc'?'epc':format!,lang));
  const application=await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.map(n=>JSON.parse(n.textContent!)).find(x=>x['@type']==='WebApplication'));
  expect(application.description).toBe(copy.description);expect(application.about.termCode).toBe(id);
  await expect(page.locator('.format-guide > p').first()).toHaveText(copy.content.paragraphs[0]);
  if(id==='qrcode'){await page.locator('#barcode-value').fill('https://example.com/');await expect(page.locator('#download-svg')).toBeEnabled();}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
 test('specific QR assistant copy remains distinct from format metadata: '+lang,async({page})=>{
  const copy=qrToolsText[lang].pages.wifi;await page.goto('/'+lang+'/wifi/');
  await expect(page.locator('h1')).toHaveText(copy.title);await expect(page.locator('meta[name=description]')).toHaveAttribute('content',copy.description);
  await expect(page.locator('.barcode-action-lead')).toHaveCount(0);
 });
}
