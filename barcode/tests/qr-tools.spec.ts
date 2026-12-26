import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import bwipNode from 'bwip-js/node';
import {planBarcode,captionDrawing} from '../../backend/src/barcode-core.ts';
import {buildQrPayload,qrAssistantIds,qrExamples} from '../src/lib/qr-payload.ts';
import {decodeBarcodePixels} from '../src/lib/barcode-reader.ts';
import {qrToolsText} from '../src/lib/qr-tools-text.ts';
import {barcodeText} from '../src/lib/barcode-text.ts';
import {formatUse} from '../src/lib/format-information.ts';
const pngFor=(type:string,text:string)=>{const plan=planBarcode({type,text,scale:3});return bwipNode.render(plan.options,captionDrawing(bwipNode.drawingZlibPng(),plan,bwipNode));};
async function generatedText(page:Page){
 await expect(page.locator('#barcode-image')).toBeVisible();
 const pixels=await page.locator('#barcode-image').evaluate(async element=>{
  const image=element as HTMLImageElement;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  return {width:canvas.width,height:canvas.height,gray:Array.from({length:canvas.width*canvas.height},(_,i)=>(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])/4)};
 });
 return decodeBarcodePixels({...pixels,gray:Uint8ClampedArray.from(pixels.gray)}).text;
}
test.beforeEach(async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});});

test('all QR assistants generate scannable examples, downloads and correctly encoded API URLs in four languages',async({page})=>{
 const calls:string[]=[];page.on('request',request=>calls.push(request.url()));
 for(const lang of ['de','en','es','fr'] as const){
  for(const kind of qrAssistantIds){
   await page.goto(`/${lang}/${kind}/`);await expect(page.locator('h1')).toHaveText(qrToolsText[lang].pages[kind].title);
   await expect(page.locator('#generator')).toHaveAttribute('data-ready','true');
   await page.locator('#use-example').click();await expect(page.locator('#download-png')).toBeEnabled();
   const expected=buildQrPayload(kind,qrExamples[kind]);expect(await generatedText(page)).toBe(expected);
   await page.locator('#build-url').click();const apiUrl=new URL(await page.locator('#png-url').inputValue());
   expect(apiUrl.pathname).toBe('/api/v1/barcode/qrcode.png');expect(apiUrl.searchParams.get('text')).toBe(expected);
   if(lang==='de')for(const extension of ['png','svg']){
    const waiting=page.waitForEvent('download');await page.locator(`#download-${extension}`).click();const download=await waiting;
    expect(download.suggestedFilename()).toBe(`jacktools-${kind}.${extension}`);expect(await download.failure()).toBeNull();
   }
   await page.setViewportSize({width:320,height:900});await page.evaluate(()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.style='soft';document.documentElement.dataset.theme='dark';});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
 expect(calls.some(url=>url.includes('/api/v1/barcode/'))).toBe(false);expect(await page.evaluate(()=>Object.keys(localStorage))).toHaveLength(0);
});

test('Wi-Fi controls preserve special characters, support open networks and invalidate outdated URLs',async({page})=>{
 await page.goto('/de/wifi/');await page.locator('#use-example').click();
 await page.locator('#qr-ssid').fill('Gäste;:"\\, Café');await page.locator('#qr-password').fill('secret;:"\\, password');await page.locator('[name=hidden]').check();
 await page.locator('#barcode-form button[type=submit]').click();
 expect(await generatedText(page)).toBe(buildQrPayload('wifi',{ssid:'Gäste;:"\\, Café',password:'secret;:"\\, password',security:'WPA',hidden:'on'}));
 await page.locator('#build-url').click();await page.locator('[name=security][value=nopass]').check();
 await expect(page.locator('#image-urls')).toBeHidden();await expect(page.locator('#qr-password-field')).toBeHidden();await expect(page.locator('#qr-password')).toBeDisabled();
 await page.locator('#barcode-form button[type=submit]').click();expect(await generatedText(page)).not.toContain('P:');
 await page.locator('[name=security][value=WPA]').check();await expect(page.locator('#qr-password')).toBeEnabled();
 await page.locator('#qr-ssid').fill('é'.repeat(17));await page.locator('#barcode-form button[type=submit]').click();
 await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.de.errors.ssid);await expect(page.locator('#download-png')).toBeDisabled();
});

test('assistant validation does not leave a stale generated image',async({page})=>{
 for(const [kind,field,value,error] of [['vcard','qr-phone','030 12345','phone'],['email','qr-email','broken','email'],['phone','qr-phone','+49;ext=123','phone']] as const){
  await page.goto(`/de/${kind}/`);await page.locator('#use-example').click();await page.locator('#build-url').click();
  await page.locator(`#${field}`).fill(value);await expect(page.locator('#download-png')).toBeDisabled();await expect(page.locator('#image-urls')).toBeHidden();
  if(kind!=='email'){await page.locator('#barcode-form button[type=submit]').click();await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.de.errors[error]);}
  await page.reload();await expect(page.locator(`#${field}`)).toHaveValue('');
 }
 await page.goto('/de/vcard/');await page.locator('#barcode-form button[type=submit]').click();await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.de.errors.name);
});

test('image reader decodes QR and common barcodes, copies and downloads text without opening contents',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{document.documentElement.dataset.copiedText=value;}}});});
 const requests:string[]=[];page.on('request',request=>requests.push(request.url()));
 await page.goto('/de/read/');await expect(page.locator('#barcode-reader')).toHaveAttribute('data-ready','true');
 const cases=[['qrcode','https://example.com/?secret=Grüße&x=1','QR CODE'],['code128','JackTools 123','CODE 128'],['ean13','9520123456788','EAN 13'],['datamatrix','Data Matrix 42','DATA MATRIX'],['azteccode','Aztec 42','AZTEC'],['pdf417','PDF417 42','PDF 417']] as const;
 for(const [type,value,format] of cases){
  await page.locator('#reader-file').setInputFiles({name:`${type}.png`,mimeType:'image/png',buffer:await pngFor(type,value)});
  await expect(page.locator('[data-reader-text]')).toHaveValue(value,{timeout:20_000});await expect(page.locator('[data-reader-format]')).toHaveText(format);
  await expect(page.locator('#reader-result')).toHaveAttribute('aria-busy','false');
  await page.locator('[data-copy-result]').click();await expect(page.locator('html')).toHaveAttribute('data-copied-text',value);
  const waiting=page.waitForEvent('download');await page.locator('[data-download-result]').click();const download=await waiting;
  expect(download.suggestedFilename()).toBe('jacktools-barcode.txt');expect(await readFile((await download.path())!,'utf8')).toBe(value);
 }
 expect(requests.some(url=>url.startsWith('https://example.com')||url.includes('/api/v1/barcode/'))).toBe(false);
 expect(requests.filter(url=>url.includes('secret='))).toHaveLength(0);expect(await page.evaluate(()=>Object.keys(localStorage))).toHaveLength(0);
 await page.locator('#reader-clear').click();await expect(page.locator('[data-reader-text]')).toBeHidden();await expect(page.locator('[data-copy-result]')).toHaveCount(0);await expect(page.locator('#reader-image')).not.toHaveAttribute('src');
});

test('reader handles drag-and-drop, rotated and inverted codes, Unicode, clipboard denial and literal HTML',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied');}}});});
 const requests:string[]=[];page.on('request',request=>requests.push(request.url()));
 await page.goto('/fr/read/');
 for(const [type,value,rotate,invert,mime] of [['code128','Vertical 123',true,false,'image/png'],['qrcode','Grüße & café <img src="https://example.com/trap">',false,true,'image/png'],['qrcode','JPEG QR 42',false,false,'image/jpeg'],['qrcode','WebP QR 42',false,false,'image/webp']] as const){
  const original=await pngFor(type,value);
  await page.evaluate(async({data,rotate,invert,mime})=>{
   const image=new Image();image.src=`data:image/png;base64,${data}`;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=rotate?image.naturalHeight:image.naturalWidth;canvas.height=rotate?image.naturalWidth:image.naturalHeight;
   const ctx=canvas.getContext('2d')!;if(rotate){ctx.translate(canvas.width,0);ctx.rotate(Math.PI/2);}ctx.drawImage(image,0,0);
   if(invert){const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);for(let i=0;i<pixels.data.length;i+=4){pixels.data[i]=255-pixels.data[i];pixels.data[i+1]=255-pixels.data[i+1];pixels.data[i+2]=255-pixels.data[i+2];}ctx.putImageData(pixels,0,0);}
   const blob=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!),mime));
   const transfer=new DataTransfer();transfer.items.add(new File([blob],'test-image',{type:mime}));
   document.getElementById('reader-drop')!.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:transfer}));
  },{data:original.toString('base64'),rotate,invert,mime});
  await expect(page.locator('[data-reader-text]')).toHaveValue(value,{timeout:20_000});
  await expect(page.locator('#reader-result img')).toHaveCount(0);
  await page.locator('[data-copy-result]').click();await expect(page.locator('[data-reader-text]')).toBeFocused();
  await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.fr.reader.copyError);
  expect(await page.locator('[data-reader-text]').evaluate((element:HTMLTextAreaElement)=>element.value.slice(element.selectionStart,element.selectionEnd))).toBe(value);
 }
 expect(requests.some(url=>url.includes('example.com/trap'))).toBe(false);
});


test('reader rejects unsafe and oversized files, clears old data and cancels in-flight work',async({page})=>{
 await page.goto('/de/read/');
 await page.locator('#reader-file').setInputFiles({name:'qr.png',mimeType:'image/png',buffer:await pngFor('qrcode','old result')});
 await expect(page.locator('[data-reader-text]')).toHaveValue('old result',{timeout:20_000});
 for(const file of [
  {name:'document.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7')},
  {name:'unsafe.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/trap"/></svg>')},
  {name:'renamed.png',mimeType:'image/png',buffer:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/trap"/></svg>')},
  {name:'broken.png',mimeType:'image/png',buffer:Buffer.from('not an image')},
  {name:'huge.png',mimeType:'image/png',buffer:Buffer.alloc(10*1024*1024+1)}
 ]){
  await page.locator('#reader-file').setInputFiles(file);await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.de.reader.invalid);
  await expect(page.locator('[data-reader-text]')).toBeHidden();await expect(page.locator('[data-copy-result]')).toHaveCount(0);
 }
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=8193;canvas.height=1;
  const blob=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!)));
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'wide.png',{type:'image/png'}));
  document.getElementById('reader-drop')!.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer}));
 });
 await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.de.reader.invalid);
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=400;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,400,400);
  const blob=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!)));
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'empty.png',{type:'image/png'}));
  document.getElementById('reader-drop')!.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer}));
 });
 await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.de.reader.notFound,{timeout:20_000});
 await page.locator('#reader-file').setInputFiles({name:'qr.png',mimeType:'image/png',buffer:await pngFor('qrcode','new result')});
 await page.locator('#reader-clear').click();await expect(page.locator('[data-reader-text]')).toBeHidden();await expect(page.locator('#reader-status')).toBeEmpty();
 await page.waitForTimeout(500);await expect(page.locator('[data-copy-result]')).toHaveCount(0);
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#reader-image')).not.toHaveAttribute('src');
});

test('home discovery and reader remain localized, keyboard-accessible and usable on narrow screens',async({page,browser})=>{
 for(const lang of ['en','de','es','fr'] as const){
  await page.goto(`/${lang}/`);
  await expect(page.locator('.qr-tool-card')).toHaveCount(6);
  await page.locator(`.qr-tool-card[href="/${lang}/read/"]`).focus();await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`/${lang}/read/`);await expect(page.locator('h1')).toHaveText(qrToolsText[lang].reader.title);
  await page.setViewportSize({width:320,height:900});await page.evaluate(()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.style='minimal';document.documentElement.dataset.theme='dark';});
  await expect(page.locator('#reader-file')).toBeEnabled();await page.locator('#reader-file').focus();await expect(page.locator('#reader-file')).toBeFocused();await expect(page.locator('.reader-file-choice')).toHaveCSS('outline-style','solid');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('.site-header [data-tool-mode=generate]').click();await expect(page).toHaveURL(`/${lang}/`);
 }
 const context=await browser.newContext({javaScriptEnabled:false});
 try{
  const noScript=await context.newPage();await noScript.goto('http://127.0.0.1:4439/de/read/');
  await expect(noScript.locator('#reader-file')).toBeDisabled();await expect(noScript.locator('noscript p')).toBeVisible();await expect(noScript.locator('noscript p')).toHaveJSProperty('textContent',qrToolsText.de.reader.noScript);
 }finally{await context.close();}
});

test('GiroCode is discoverable in the localized QR assistants and their compact version',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/`);
  const card=page.locator(`.qr-tool-card[href="/${lang}/epc/"]`);
  await expect(card).toBeVisible();await expect(card.locator('strong')).toHaveText(barcodeText[lang].epc);
  await expect(card.locator('span>span')).toHaveText(formatUse('epc',lang));
  await expect(card.locator('[data-action-icon=bank]')).toHaveAttribute('aria-hidden','true');
  await page.setViewportSize({width:320,height:900});await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await card.focus();await page.keyboard.press('Enter');await expect(page).toHaveURL(`/${lang}/epc/`);
  await expect(page.locator('#payment-iban')).toBeVisible();await page.locator('#use-example').click();await expect(page.locator('#barcode-image')).toBeVisible();
  await page.goto(`/${lang}/qrcode/`);
  const compact=page.locator(`.qr-tools-compact .qr-tool-card[href="/${lang}/epc/"]`);
  await expect(compact).toBeVisible();await expect(compact.locator('strong')).toHaveText(barcodeText[lang].epc);
  await expect(compact.locator('span>span')).toHaveCount(0);await compact.click();await expect(page).toHaveURL(`/${lang}/epc/`);
 }
});

test('QR assistants precede the format search on the generate homepage in every language and viewport',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/`);
  await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:900});
   const intro=(await page.locator('.barcode-home-intro').boundingBox())!,assistants=(await page.locator('.qr-tools').boundingBox())!,catalogue=(await page.locator('.catalog-discovery').boundingBox())!;
   expect(assistants.y).toBeGreaterThanOrEqual(intro.y+intro.height);
   expect(catalogue.y).toBeGreaterThanOrEqual(assistants.y+assistants.height);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});
