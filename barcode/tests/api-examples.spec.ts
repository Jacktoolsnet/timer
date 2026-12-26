import {test,expect} from '@playwright/test';
import {apiDocs,apiExamples} from '../src/lib/api-docs';
import {barcodeText} from '../src/lib/barcode-text';

const keys=['qrPng','qrSvg','linear','epc'] as const;
test.beforeEach(async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});});

test('example URL actions are icon-only, localized, touch-sized and copy the exact URL',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{document.documentElement.dataset.lastCopied=value;}}});
 });
 const calls:string[]=[];page.on('request',request=>calls.push(request.url()));
 await page.setViewportSize({width:320,height:800});
 for(const lang of ['de','en','es','fr'] as const){
  const d=apiDocs[lang];await page.goto(`/${lang}/usage/`);
  await page.evaluate(()=>{document.documentElement.dataset.theme='dark';document.documentElement.dataset.style='soft';document.documentElement.style.setProperty('--font-scale','1.3');});
  for(const key of keys){
   const label=key==='epc'?d.epcExample:d[key];
   const example=page.locator(`[data-api-example=${key}]`);
   const copy=example.getByRole('button',{name:d.copyExample.replace('{example}',label),exact:true});
   const open=example.getByRole('link',{name:d.openExample.replace('{example}',label),exact:true});
   await expect(copy).toBeEnabled();await expect(open).toHaveAttribute('href',apiExamples(lang)[key]);
   expect(await copy.innerText()).toBe('');expect(await open.innerText()).toBe('');
   await expect(copy).toHaveAttribute('title',await copy.getAttribute('aria-label') as string);
   await expect(open).toHaveAttribute('title',await open.getAttribute('aria-label') as string);
   await copy.focus();await page.keyboard.press('Enter');
   await expect(page.locator('html')).toHaveAttribute('data-last-copied',apiExamples(lang)[key]);
   await expect(copy).toHaveAttribute('data-copied','true');await expect(copy.locator('[data-action-icon=check]')).toBeVisible();
   await expect(example.getByRole('status')).toHaveText(barcodeText[lang].copied);
   await expect(page.locator('[data-copy-example][data-copied]')).toHaveCount(1);
   const header=(await example.locator('figcaption').boundingBox())!;
   for(const action of [copy,open]){
    const box=(await action.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(header.x);expect(box.x+box.width).toBeLessThanOrEqual(header.x+header.width);
   }
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(calls.some(url=>url.includes('/api/v1/barcode/'))).toBe(false);
});

test('opening an example explicitly creates a new tab without opener or referrer',async({page,context})=>{
 const requests:Array<{url:string;referrer:string|undefined}>=[];
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.pathname.startsWith('/api/v1/barcode/')){
   requests.push({url:url.href,referrer:route.request().headers().referer});
   return route.fulfill({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1" />'});
  }
  return ['localhost','127.0.0.1'].includes(url.hostname)?route.continue():route.abort();
 });
 await page.goto('/de/usage/');expect(requests).toHaveLength(0);
 for(const key of keys){
  const example=page.locator(`[data-api-example=${key}]`),link=example.getByRole('link');
  await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel','noopener noreferrer');
  const popupPromise=page.waitForEvent('popup');await link.click();const popup=await popupPromise;
  try{
   await expect(popup).toHaveURL(apiExamples('de')[key]);
   expect(await popup.evaluate(()=>window.opener===null)).toBe(true);
   expect(requests.at(-1)).toEqual({url:apiExamples('de')[key],referrer:undefined});
   await expect(page).toHaveURL('/de/usage/');
  }finally{await popup.close();}
 }
 expect(requests).toHaveLength(4);
});

test('clipboard failure selects the example URL and explains manual copying',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied');}}});});
 await page.goto('/de/usage/');
 for(const key of keys){
  const example=page.locator(`[data-api-example=${key}]`);await example.getByRole('button').click();
  await expect(page.locator('#barcode-toast-message')).toHaveText(barcodeText.de.copyError);
  await expect(page.locator('#barcode-toast')).toBeVisible();await expect(example.locator('pre')).toBeFocused();
  expect(await page.evaluate(()=>window.getSelection()?.toString())).toBe(apiExamples('de')[key]);
  await expect(page.locator('[data-copy-example][data-copied]')).toHaveCount(0);
 }
});

test('without JavaScript example URLs retain native new-tab links and disabled copy buttons',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 try{
  const page=await context.newPage();await page.goto('http://127.0.0.1:4439/de/usage/');
  for(const key of keys){
   const example=page.locator(`[data-api-example=${key}]`);
   await expect(example.getByRole('button')).toBeDisabled();
   await expect(example.getByRole('link')).toHaveAttribute('href',apiExamples('de')[key]);
   await expect(example.getByRole('link')).toHaveAttribute('target','_blank');
  }
 }finally{await context.close();}
});
