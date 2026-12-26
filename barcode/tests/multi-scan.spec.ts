import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import bwipNode from 'bwip-js/node';
import {planBarcode,captionDrawing} from '../../backend/src/barcode-core.ts';
import {qrToolsText} from '../src/lib/qr-tools-text';
import {scanResultsText} from '../src/lib/scan-results';
const cases=[['qrcode','Grüße & café'],['qrcode','https://example.com/private?value=42'],['code128','Mixed 123'],['datamatrix','Matrix 42'],['qrcode','Grüße & café'],['ean13','9520123456788']] as const;
async function composite(page:Page){
 const images=await Promise.all(cases.map(async([type,text])=>{const plan=planBarcode({type,text,scale:3});const png=await bwipNode.render(plan.options,captionDrawing(bwipNode.drawingZlibPng(),plan,bwipNode));return png.toString('base64');}));
 await page.evaluate(async images=>{
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1200;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  for(const [index,source] of images.entries()){
   const image=new Image();image.src=`data:image/png;base64,${source}`;await image.decode();
   const ratio=Math.min(1,680/image.naturalWidth,300/image.naturalHeight);ctx.drawImage(image,60+(index%2)*800,40+Math.floor(index/2)*400,image.naturalWidth*ratio,image.naturalHeight*ratio);
  }
  const blob=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!),'image/png'));
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'multiple-codes.png',{type:'image/png'}));
  document.getElementById('reader-drop')!.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:transfer}));
 },images);
}
test('mixed codes and duplicate contents in one image produce individual safe results and combined exports',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{document.documentElement.dataset.copiedText=value;}}});});
 const requests:string[]=[];page.on('request',request=>requests.push(request.url()));
 await page.goto('/de/read/');await expect(page.locator('#reader-file')).toBeEnabled();await composite(page);
 await expect(page.locator('.reader-code')).toHaveCount(cases.length,{timeout:20_000});
 await expect(page.locator('#reader-count')).toHaveText(qrToolsText.de.reader.found.replace('{count}',String(cases.length)));
 const found=await page.locator('[data-reader-text]').evaluateAll(elements=>elements.map(element=>(element as HTMLTextAreaElement).value));
 expect([...found].sort()).toEqual(cases.map(([,text])=>text).sort());expect(found.filter(value=>value==='Grüße & café')).toHaveLength(2);
 const all=[];
 for(const card of await page.locator('.reader-code').all()){
  const field=card.locator('[data-reader-text]'),value=await field.inputValue(),format=await card.locator('[data-reader-format]').innerText();all.push({text:value,format,x:0,y:0});
  await card.locator('[data-copy-result]').click();await expect(page.locator('html')).toHaveAttribute('data-copied-text',value);
  await expect(card.locator('[data-result-copy-status]')).toHaveText(qrToolsText.de.reader.copied);
 }
 await page.locator('#reader-copy-all').click();await expect(page.locator('html')).toHaveAttribute('data-copied-text',scanResultsText(all));
 const waiting=page.waitForEvent('download');await page.locator('#reader-download-all').click();const download=await waiting;
 expect(download.suggestedFilename()).toBe('jacktools-barcodes.txt');expect(await readFile((await download.path())!,'utf8')).toBe(scanResultsText(all));
 const singleWaiting=page.waitForEvent('download');await page.locator('[data-download-result]').nth(2).click();const single=await singleWaiting;
 expect(single.suggestedFilename()).toBe('jacktools-barcode-3.txt');expect(await readFile((await single.path())!,'utf8')).toBe(all[2].text);
 expect(requests.some(url=>url.includes('example.com')||url.includes('unpkg.com')||url.includes('jsdelivr.net')||url.includes('/api/v1/barcode/'))).toBe(false);
 expect(requests.some(url=>url.includes('.wasm'))).toBe(true);
 await page.setViewportSize({width:320,height:900});await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#reader-clear').click();await expect(page.locator('.reader-code')).toHaveCount(0);await expect(page.locator('#reader-all-actions')).toBeHidden();
});

test('combined copy and text-download buttons stay side by side in every language and on narrow screens',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/read/`);await expect(page.locator('#reader-file')).toBeEnabled();
  await expect(page.locator('#reader-all-actions')).toBeHidden();await composite(page);
  await expect(page.locator('.reader-code')).toHaveCount(cases.length,{timeout:20_000});
  for(const style of ['technical','minimal','warm','soft']){
   await page.evaluate(style=>{document.documentElement.dataset.style=style;document.documentElement.style.setProperty('--font-scale','1.3');},style);
   for(const width of [1440,1024,820,390,320]){
    await page.setViewportSize({width,height:900});
    const copy=page.locator('#reader-copy-all'),download=page.locator('#reader-download-all');
    await expect(copy).toBeVisible();await expect(download).toBeVisible();
    const left=(await copy.boundingBox())!,right=(await download.boundingBox())!;
    expect(Math.abs(left.y-right.y)).toBeLessThan(1);expect(Math.abs(left.height-right.height)).toBeLessThan(1);
    expect(right.x).toBeGreaterThan(left.x+left.width);expect(Math.abs(left.width-right.width)).toBeLessThan(1);
    for(const action of [copy,download]){
     expect(await action.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
     expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   }
  }
  await page.locator('#reader-clear').click();await expect(page.locator('#reader-all-actions')).toBeHidden();
 }
});

test('multiple-result clipboard denial offers exact manual selection, including combined output',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied');}}});});
 await page.goto('/fr/read/');await expect(page.locator('#reader-file')).toBeEnabled();await composite(page);
 await expect(page.locator('.reader-code')).toHaveCount(cases.length,{timeout:20_000});
 await page.locator('[data-copy-result]').nth(1).click();const field=page.locator('[data-reader-text]').nth(1);
 await expect(field).toBeFocused();expect(await field.evaluate((element:HTMLTextAreaElement)=>element.value.slice(element.selectionStart,element.selectionEnd))).toBe(await field.inputValue());
 await page.locator('#reader-copy-all').click();await expect(page.locator('#reader-manual-copy')).toBeFocused();
 await expect(page.locator('#barcode-toast-message')).toHaveText(qrToolsText.fr.reader.copyError);
 const combined=await page.locator('#reader-manual-copy').inputValue();expect(combined).toContain('1. ');expect(combined).toContain('6. ');
 await page.locator('#reader-clear').click();await expect(page.locator('#reader-manual-copy')).toHaveCount(0);
});

test('multi-code search is bounded and clearly reports the 32-symbol limit',async({page})=>{
 await page.goto('/en/read/');await expect(page.locator('#reader-file')).toBeEnabled();
 const images=await Promise.all(Array.from({length:33},async(_,index)=>{
  const plan=planBarcode({type:'qrcode',text:`Limit ${index+1}`,scale:2});const png=await bwipNode.render(plan.options,captionDrawing(bwipNode.drawingZlibPng(),plan,bwipNode));return png.toString('base64');
 }));
 await page.evaluate(async images=>{
  const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=1800;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,1800,1800);
  for(const [index,source] of images.entries()){
   const image=new Image();image.src=`data:image/png;base64,${source}`;await image.decode();ctx.drawImage(image,30+(index%6)*300,30+Math.floor(index/6)*300);
  }
  const blob=await new Promise<Blob>(resolve=>canvas.toBlob(blob=>resolve(blob!)));
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'limit.png',{type:'image/png'}));
  document.getElementById('reader-drop')!.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer}));
 },images);
 await expect(page.locator('.reader-code')).toHaveCount(32,{timeout:20_000});await expect(page.locator('#reader-count')).toContainText(qrToolsText.en.reader.limitReached);
});
