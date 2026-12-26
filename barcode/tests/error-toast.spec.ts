import {test,expect} from '@playwright/test';
import {getDictionary} from '../src/lib/i18n';
import {qrToolsText} from '../src/lib/qr-tools-text';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});

test('reader errors use one localized, dismissible toast without moving the form or stealing focus',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/read/`);const input=page.locator('#reader-file'),toast=page.locator('#barcode-toast');
  await expect(input).toBeEnabled();await expect(toast).toBeHidden();await input.focus();
  const before=await page.locator('#reader-result').boundingBox();
  await input.setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('not an image')});
  await expect(toast).toBeVisible();await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText[lang].reader.invalid);
  await expect(page.locator('#barcode-toast-message')).toHaveAttribute('role','alert');
  await expect(page.locator('#reader-status')).toBeEmpty();await expect(input).toBeFocused();
  expect(await page.locator('#reader-result').boundingBox()).toEqual(before);
  await expect(toast.locator('[data-action-icon=warning]')).toHaveAttribute('aria-hidden','true');
  const close=toast.getByRole('button',{name:getDictionary(lang).close,exact:true});
  await close.focus();await page.keyboard.press('Escape');await expect(toast).toBeHidden();await expect(input).toBeFocused();
  await input.setInputFiles({name:'document.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});
  await expect(toast).toBeVisible();await close.click();await expect(toast).toBeHidden();await expect(input).toBeFocused();
  await input.setInputFiles({name:'document.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});
  await expect(toast).toBeVisible();await page.locator('#reader-clear').click();await expect(toast).toBeHidden();
 }
});

test('the no-code toast fits all styles, themes and languages on narrow screens and stays readable',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/read/`);await expect(page.locator('#reader-file')).toBeEnabled();
  // Use a real blank raster and the real decoder, not a synthetic error event.
  await page.evaluate(async()=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=200;
   const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,200,200);
   const blob=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!)));
   const transfer=new DataTransfer();transfer.items.add(new File([blob],'blank.png',{type:'image/png'}));
   document.getElementById('reader-drop')!.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer}));
  });
  const toast=page.locator('#barcode-toast');await expect(toast).toBeVisible({timeout:20_000});
  await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText[lang].reader.notFound);
  await expect(page.locator('#reader-result')).toHaveAttribute('aria-busy','false');
  for(const style of ['technical','minimal','warm','soft'])for(const theme of ['light','dark']){
   await page.evaluate(({style,theme})=>{document.documentElement.dataset.style=style;document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-scale','1.3');},{style,theme});
   for(const width of [1440,320]){
    await page.setViewportSize({width,height:700});const bounds=(await toast.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(width);
    expect(bounds.y).toBeGreaterThanOrEqual(0);expect(bounds.y+bounds.height).toBeLessThanOrEqual(700);
    await expect(toast).toHaveCSS('position','fixed');await expect(toast).toHaveCSS('animation-name','none');
    await expect(toast).toHaveCSS('border-radius',style==='technical'?'8px':style==='minimal'?'3px':style==='soft'?'24px':'16px');
    expect(await toast.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    const close=(await page.locator('#barcode-toast-close').boundingBox())!;expect(close.width).toBeGreaterThanOrEqual(44);expect(close.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   }
  }
  await page.locator('#reader-clear').click();await expect(toast).toBeHidden();
 }
});

test('long instructions do not disappear on a timer and a new error replaces the previous toast',async({page})=>{
 await page.goto('/de/read/');const input=page.locator('#reader-file');await expect(input).toBeEnabled();
 await input.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('invalid')});
 await expect(page.locator('#barcode-toast')).toBeVisible();
 await page.waitForTimeout(5100);await expect(page.locator('#barcode-toast')).toBeVisible();
 await input.setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('invalid again')});
 await expect(page.locator('.barcode-toast:visible')).toHaveCount(1);
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#barcode-toast')).toBeHidden();
});
