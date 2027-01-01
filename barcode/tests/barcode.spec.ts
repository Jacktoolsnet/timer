import {test,expect,type Page} from '@playwright/test';
import bwipNode from 'bwip-js/node';
import {planBarcode,captionDrawing,requestFromQuery} from '../../backend/src/barcode-core.ts';
import {paymentExamples} from '../src/lib/barcode-examples.ts';
import {barcodeText} from '../src/lib/barcode-text.ts';
import {apiDocs,apiExamples} from '../src/lib/api-docs.ts';
import {MultiFormatReader,RGBLuminanceSource,HybridBinarizer,BinaryBitmap,DecodeHintType,BarcodeFormat} from '@zxing/library';
async function selectCategory(page:Page,value:string){
 await page.locator('#format-category-trigger').click();
 await page.locator(`[data-category-option][data-value="${value}"]`).click();
}
async function decode(page:Page,format:BarcodeFormat){
 const pixels=await page.locator('#barcode-image').evaluate(async element=>{
  const image=element as HTMLImageElement;await image.decode();
  const svg=await(await fetch(image.src)).text();const size=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)!;
  const canvas=document.createElement('canvas');canvas.width=Number(size[1]);canvas.height=Number(size[2]);
  const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  return {width:canvas.width,height:canvas.height,gray:Array.from({length:canvas.width*canvas.height},(_,i)=>(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])/4)};
 });
 const reader=new MultiFormatReader();
 const hints=new Map();hints.set(DecodeHintType.POSSIBLE_FORMATS,[format]);hints.set(DecodeHintType.CHARACTER_SET,'UTF-8');
 return reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(Uint8ClampedArray.from(pixels.gray),pixels.width,pixels.height))),hints).getText();
}
test.beforeEach(async({page})=>{await page.route('https://pagead2.googlesyndication.com/**',route=>route.abort());});
test('scale 1 captions have clear gaps between accented text lines in SVG and PNG',async({page})=>{
 const text=Array(3).fill('ÄÖÜ gjpqy Überweisung').join('\n');
 await page.goto('/de/qrcode/');await page.locator('#barcode-value').fill(text);
 await page.locator('#barcode-scale').focus();await page.keyboard.press('Home');
 await page.locator('#barcode-caption').check();await page.locator('#barcode-form button[type=submit]').click();
 await expect(page.locator('#download-png')).toBeEnabled();
 const plan=planBarcode({type:'qrcode',text,scale:1,label:true});
 const plain=bwipNode.toSVG({...plan.options,includetext:false});
 const plainHeight=Number(plain.match(/viewBox="0 0 [\d.]+ ([\d.]+)"/)![1]);
 const png=await bwipNode.render(plan.options,captionDrawing(bwipNode.drawingZlibPng(),plan,bwipNode));
 for(const format of ['svg','png']){
  const runs=await page.locator('#barcode-image').evaluate(async(element,{format,png,plainHeight})=>{
   const source=element as HTMLImageElement;await source.decode();
   const image=new Image();image.src=format==='svg'?source.src:`data:image/png;base64,${png}`;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
   const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   const runs:Array<{start:number;end:number}>=[];
   for(let y=plainHeight;y<canvas.height;y++){
    let ink=false;
    for(let x=0;x<canvas.width;x++){const i=4*(y*canvas.width+x);if(pixels[i]<128){ink=true;break;}}
    // At this size an umlaut can have a single blank row above its letter.
    if(ink){if(!runs.length||y-runs.at(-1)!.end>2)runs.push({start:y,end:y});else runs.at(-1)!.end=y;}
   }
   return runs;
  },{format,png:png.toString('base64'),plainHeight});
  expect(runs,format).toHaveLength(3);
  for(let i=1;i<runs.length;i++)expect(runs[i].start-runs[i-1].end-1,format).toBeGreaterThanOrEqual(3);
 }
 expect(await decode(page,BarcodeFormat.QR_CODE)).toBe(text);
});
test('local QR generation, optional caption, PNG/SVG downloads and no payload requests',async({page})=>{
 const calls:string[]=[];page.on('request',request=>calls.push(request.url()));
 await page.goto('/de/qrcode/');await page.locator('#barcode-value').fill('https://jacktools.net/?test=Grüße');await page.locator('#barcode-form button[type=submit]').click();
 await expect(page.locator('#barcode-image')).toBeVisible();await expect(page.locator('#barcode-status')).toBeEmpty();
 await expect(page.locator('#download-png')).toBeEnabled();expect(await decode(page,BarcodeFormat.QR_CODE)).toBe('https://jacktools.net/?test=Grüße');
 const plain=await page.locator('#barcode-image').evaluate(image=>fetch((image as HTMLImageElement).src).then(r=>r.text()));
 await page.locator('[name=label]').check();await expect(page.locator('#download-png')).toBeEnabled();
 const caption=await page.locator('#barcode-image').evaluate(image=>fetch((image as HTMLImageElement).src).then(r=>r.text()));expect(caption.length).toBeGreaterThan(plain.length);
 expect(await decode(page,BarcodeFormat.QR_CODE)).toBe('https://jacktools.net/?test=Grüße');
 for(const extension of ['png','svg']){
  const waiting=page.waitForEvent('download');await page.locator(`#download-${extension}`).click();const download=await waiting;
  expect(download.suggestedFilename()).toBe(`jacktools-qrcode.${extension}`);expect(await download.failure()).toBeNull();
 }
 const result=page.getByRole('region',{name:'Dein Code',exact:true});
 await expect(result.locator('.barcode-api')).toHaveCount(1);await expect(result.locator('#api-title')).toHaveJSProperty('tagName','H3');
 await result.locator('#build-url').click();await expect(result.locator('#image-urls')).toBeVisible();await expect(result.locator('#png-url')).toBeVisible();await expect(result.locator('#svg-url')).toBeVisible();const url=new URL(await page.locator('#png-url').inputValue());expect(url.searchParams.get('text')).toBe('https://jacktools.net/?test=Grüße');expect(url.searchParams.get('label')).toBe('1');
 expect(calls.filter(url=>url.includes('/api/v1/barcode/'))).toHaveLength(0);
 expect(await page.evaluate(()=>Object.keys(localStorage))).toHaveLength(0);
 await page.locator('#barcode-value').fill('');await expect(page.locator('#download-png')).toBeDisabled();await expect(page.locator('#image-urls')).toBeHidden();
});
test('EAN and Code 128 round trips, validation, example and filtering',async({page})=>{
 for(const [type,format,value] of [['ean13',BarcodeFormat.EAN_13,'9520123456788'],['code128',BarcodeFormat.CODE_128,'JackTools 123']] as const){
  await page.goto(`/en/${type}/`);await page.locator('#barcode-value').fill(value);await page.locator('#barcode-form button[type=submit]').click();expect(await decode(page,format)).toBe(value);
 }
 await page.goto('/de/ean13/');await page.locator('#barcode-value').fill('not digits');await page.locator('#barcode-form button[type=submit]').click();await expect(page.locator('#barcode-toast-message')).toContainText('nicht codiert');await expect(page.locator('#download-png')).toBeDisabled();
 await page.locator('#use-example').click();await expect(page.locator('#download-png')).toBeEnabled();
 await page.locator('.site-header [data-tool-mode=generate]').click();await expect(page).toHaveURL('/de/');
 await page.locator('#format-search').fill('code128');await expect(page.locator('[data-format]:visible')).toHaveCount(2);
 await selectCategory(page,'payment');await expect(page.locator('#no-formats')).toBeVisible();
 await page.locator('#format-search').fill('');await expect(page.locator('[data-format]:visible')).toHaveCount(1);
});
test('GiroCode round trip, validation, no third-party scripts and no saved payment values',async({page})=>{
 const calls:string[]=[];page.on('request',request=>calls.push(request.url()));await page.goto('/de/epc/');
 await page.locator('#payment-name').fill('Erika Mustermänn');await page.locator('#payment-iban').fill('DE89370400440532013000');await page.locator('#payment-amount').fill('12,50');await page.locator('#payment-message').fill('Rechnung 42');await page.locator('#barcode-form button[type=submit]').click();
 expect(await decode(page,BarcodeFormat.QR_CODE)).toBe('BCD\n002\n1\nSCT\n\nErika Mustermänn\nDE89370400440532013000\nEUR12.50\n\n\nRechnung 42');
 expect(calls.some(url=>url.includes('googlesyndication')||url.includes('/api/v1/barcode/'))).toBe(false);
 await page.locator('#build-url').click();expect(new URL(await page.locator('#png-url').inputValue()).searchParams.get('name')).toBe('Erika Mustermänn');
 await page.locator('#payment-iban').fill('DE00370400440532013000');await page.locator('#barcode-form button[type=submit]').click();await expect(page.locator('#barcode-toast-message')).toContainText('IBAN');await expect(page.locator('#download-png')).toBeDisabled();await expect(page.locator('#image-urls')).toBeHidden();
 await page.reload();await expect(page.locator('#payment-name')).toHaveValue('');
});
test('four languages, theme defaults, opt-in appearance and mobile layout',async({page})=>{
 for(const lang of ['en','de','es','fr']){await page.goto(`/${lang}/`);await expect(page.locator('html')).toHaveAttribute('lang',lang);await expect(page.locator('#generator')).toHaveCount(0);await expect(page.locator('#format-search')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);}
 await expect(page.locator('html')).toHaveAttribute('data-palette','green');await expect(page.locator('html')).toHaveAttribute('data-style','technical');await expect(page.locator('html')).toHaveAttribute('data-theme-mode','auto');
 await page.locator('#palette-dropdown summary').click();await page.locator('#theme').click();await page.locator('[name=colorScheme][value=blue]').check({force:true});await page.locator('[name=visualStyle][value=soft]').check({force:true});await page.locator('#remember-preferences').check();await page.locator('#preferences-close').click();await page.reload();await expect(page.locator('html')).toHaveAttribute('data-palette','blue');await expect(page.locator('html')).toHaveAttribute('data-style','soft');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.setViewportSize({width:320,height:800});await page.locator('#palette-dropdown summary').click();await page.locator('#font-size').fill('3');await page.locator('#preferences-close').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.locator('#privacy-open').click();await page.locator('#clear-storage').click();expect(await page.evaluate(()=>Object.keys(localStorage))).toHaveLength(0);
});
test('storage denied leaves generation working',async({page})=>{
 await page.addInitScript(()=>{Storage.prototype.getItem=()=>{throw new Error('blocked');};Storage.prototype.setItem=()=>{throw new Error('blocked');};});await page.goto('/de/qrcode/');await page.locator('#use-example').click();await expect(page.locator('#download-png')).toBeEnabled();
});


test('home is a lightweight format finder with localized uses and no generator',async({page})=>{
 const calls:string[]=[],errors:string[]=[];page.on('request',request=>calls.push(request.url()));page.on('pageerror',error=>errors.push(error.message));
 for(const lang of ['en','de','es','fr']){
  await page.goto(`/${lang}/`);await expect(page.locator('#generator')).toHaveCount(0);await expect(page.locator('.barcode-api')).toHaveCount(0);
  await expect(page.locator('[data-format]:visible')).toHaveCount(6);await expect(page.locator('.discovery-guide h2')).toHaveCount(5);
  await page.locator('#format-search').fill('kix');await expect(page.locator('[data-format]:visible')).toHaveCount(1);await expect(page.locator('#more-formats')).toHaveAttribute('open','');
  await expect(page.locator('[data-format]:visible')).toHaveAttribute('href',`/${lang}/kix/`);
  await page.locator('#format-search').fill('');await expect(page.locator('[data-format]:visible')).toHaveCount(6);await expect(page.locator('#more-formats')).not.toHaveAttribute('open','');
  await page.locator('#format-search').fill('QR-Code');await expect(page.locator(`[data-format][href="/${lang}/qrcode/"]`)).toBeVisible();
  await page.locator('#format-search').fill('');await selectCategory(page,'payment');await expect(page.locator('[data-format]:visible')).toHaveCount(1);
  await selectCategory(page,'');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 }
 await page.goto('/de/');await page.locator('#format-search').fill('Rechnung');await expect(page.locator('[data-format]:visible')).toHaveAttribute('href','/de/epc/');
 await page.locator('#format-search').fill('Lager');await expect(page.locator('[data-format][href="/de/code128/"]')).toBeVisible();
 await page.locator('#format-search').fill('no-such-format-123');await expect(page.locator('#no-formats')).toBeVisible();
 expect(calls.some(url=>url.includes('bwip-js')||url.includes('/src/scripts/barcode.ts'))).toBe(false);expect(errors).toEqual([]);
});
test('format descriptions explain a use and navigation opens the selected generator',async({page})=>{
 await page.goto('/de/');await page.locator('[data-format][href="/de/code128/"]').click();
 await expect(page.locator('[data-format-purpose]')).toContainText('Lagerplatz');await expect(page.locator('#generator')).toBeVisible();
 await expect(page).toHaveTitle('Code 128-Generator · JackTools.Net');await page.locator('#use-example').click();await expect(page.locator('#download-png')).toBeEnabled();
 await page.goto('/de/epc/');await expect(page.locator('[data-format-purpose]')).toContainText('Rechnungen');
});

test('format filter and scale slider stay accessible, themed and functional',async({page})=>{
 await page.goto('/de/');
 const category=page.getByRole('combobox',{name:'Format',exact:true});
 await expect(category).toHaveAttribute('id','format-category-trigger');
 await expect(page.locator('[data-category-select]')).toHaveAttribute('data-enhanced','true');
 await expect(page.locator('#format-category')).toBeHidden();
 await category.focus();await expect(category).toBeFocused();
 await expect(category).toHaveCSS('outline-style','solid');
 await expect(category.locator('[data-action-icon=chevron]')).toHaveAttribute('aria-hidden','true');
 await selectCategory(page,'payment');await expect(page.locator('[data-format]:visible')).toHaveCount(1);
 await page.goto('/de/qrcode/');await page.locator('#use-example').click();
 const scale=page.getByRole('slider',{name:'Modulskalierung',exact:true});
 await expect(page.locator('[data-scale-slider]')).toHaveAttribute('data-enhanced','true');
 await scale.focus();await page.keyboard.press('End');await expect(scale).toHaveValue('4');
 await expect(page.locator('#barcode-scale-value')).toHaveText('4×');await expect(page.locator('#download-png')).toBeEnabled();
 await page.locator('#build-url').click();expect(new URL(await page.locator('#png-url').inputValue()).searchParams.get('scale')).toBe('4');
 await page.setViewportSize({width:320,height:800});
 await page.evaluate(()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';});
 await expect(scale).toHaveCSS('color-scheme','dark');
 expect(await scale.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test('category dropdown supports keyboard selection, typeahead, cancellation and outside dismissal',async({page})=>{
 await page.goto('/de/');
 const trigger=page.getByRole('combobox',{name:'Format',exact:true});
 const list=page.getByRole('listbox',{name:'Format',exact:true});
 await page.locator('#format-category-label').click();await expect(trigger).toBeFocused();
 await page.keyboard.press('End');await expect(list).toBeVisible();
 await expect(trigger).toHaveAttribute('aria-activedescendant','format-category-option-payment');
 await expect(page.getByRole('option',{name:'Alle Formate',exact:true})).toHaveAttribute('aria-selected','true');
 await page.keyboard.press('Escape');await expect(list).toBeHidden();
 await expect(page.locator('#format-category')).toHaveValue('');
 await expect(trigger).not.toHaveAttribute('aria-activedescendant',/.+/);
 await page.keyboard.press('End');await page.keyboard.press('Enter');
 await expect(list).toBeHidden();await expect(trigger).toBeFocused();
 await expect(page.locator('#format-category')).toHaveValue('payment');
 await expect(page.locator('[data-format]:visible')).toHaveAttribute('href','/de/epc/');
 await page.keyboard.press('Home');await page.keyboard.press('ArrowDown');await page.keyboard.press(' ');
 await expect(page.locator('#format-category')).toHaveValue('linear');
 await page.keyboard.press('Home');await page.keyboard.press('Enter');
 await page.keyboard.press('s');await page.keyboard.press('Enter');
 await expect(page.locator('#format-category')).toHaveValue('linear');
 await trigger.click();await page.keyboard.press('Tab');await expect(list).toBeHidden();await expect(trigger).not.toBeFocused();
 await trigger.click();await page.locator('#format-search').click();await expect(list).toBeHidden();
 await expect(page.locator('#format-category')).toHaveValue('linear');
 // The existing native value/change contract also keeps the enhanced control in sync.
 await page.locator('#format-category').evaluate((element:HTMLSelectElement)=>{element.value='postal';element.dispatchEvent(new Event('change',{bubbles:true}));});
 await expect(trigger).toContainText('Postcodes');
 await trigger.click();await expect(page.getByRole('option',{name:'Postcodes',exact:true})).toHaveAttribute('aria-selected','true');
});

test('category options have icons, counts and selected states in all languages and themes',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 for(const lang of ['en','de','es','fr'] as const){
  await page.goto(`/${lang}/`);
  const trigger=page.getByRole('combobox',{name:barcodeText[lang].type,exact:true});
  for(const [theme,style] of [['light','technical'],['dark','soft'],['dark','minimal']]){
   await page.evaluate(({theme,style})=>{document.documentElement.dataset.theme=theme;document.documentElement.dataset.style=style;document.documentElement.style.setProperty('--font-scale','1.3');},{theme,style});
   await trigger.click();
   const list=page.getByRole('listbox');await expect(list).toBeVisible();
   await expect(list.getByRole('option')).toHaveCount(6);
   await expect(list.locator('.category-option-icon svg')).toHaveCount(6);
   await expect(list.locator('[aria-selected=true]')).toHaveCount(1);
   const counts=await list.locator('.category-option-count').allTextContents();
   expect(Number(counts[0])).toBe(109);expect(Number(counts[5])).toBe(1);
   expect(counts.slice(1).reduce((sum,count)=>sum+Number(count),0)).toBe(109);
   expect(await list.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
   const bounds=(await list.boundingBox())!;
   expect(bounds.y).toBeGreaterThanOrEqual(10);expect(bounds.y+bounds.height).toBeLessThanOrEqual(790);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await page.getByRole('option',{name:barcodeText[lang].payment,exact:true}).click();
   await expect(trigger).toContainText(barcodeText[lang].payment);
   await expect(page.locator('[data-format]:visible')).toHaveAttribute('href',`/${lang}/epc/`);
  }
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await trigger.click();await expect(page.getByRole('listbox')).toBeVisible();
  await expect(page.getByRole('listbox').locator('[aria-selected=true]')).toHaveCSS('color',await page.getByRole('listbox').locator('[aria-selected=true] > svg').evaluate(element=>getComputedStyle(element).color));
  await page.keyboard.press('Escape');await page.emulateMedia({forcedColors:'none',reducedMotion:'no-preference'});
 }
});

test('category dropdown retains a labelled native fallback without JavaScript',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 try{
  const page=await context.newPage();await page.goto('http://127.0.0.1:4439/de/');
  const select=page.getByRole('combobox',{name:'Format',exact:true});
  await expect(select).toBeVisible();await expect(select).toHaveAttribute('id','format-category');
  await expect(select.locator('option')).toHaveCount(6);
  await expect(page.locator('#format-category-trigger')).toBeHidden();
  await select.selectOption('payment');await expect(select).toHaveValue('payment');
 }finally{await context.close();}
});

test('slide switches support labels, keyboard, caption generation and preference storage',async({page})=>{
 await page.goto('/de/qrcode/');await page.locator('#use-example').click();
 const caption=page.getByRole('switch',{name:'Wert unter dem Code anzeigen',exact:true});
 await expect(caption).not.toBeChecked();
 const source=()=>page.locator('#barcode-image').evaluate(image=>fetch((image as HTMLImageElement).src).then(r=>r.text()));
 const withoutCaption=await source();
 await caption.focus();await page.keyboard.press('Space');await expect(caption).toBeChecked();
 await expect(caption.locator('+ .storage-switch-track')).toHaveCSS('outline-style','solid');
 await expect(page.locator('#download-png')).toBeEnabled();
 expect((await source()).length).toBeGreaterThan(withoutCaption.length);
 await page.locator('#build-url').click();expect(new URL(await page.locator('#png-url').inputValue()).searchParams.get('label')).toBe('1');
 await page.locator('.caption-choice>span:last-child').click();await expect(caption).not.toBeChecked();
 await expect(page.locator('#download-png')).toBeEnabled();expect(await source()).toBe(withoutCaption);
 await page.locator('#palette-dropdown summary').click();
 const remember=page.locator('#remember-preferences');
 await expect(remember).toHaveAttribute('role','switch');await expect(remember).not.toBeChecked();
 await remember.focus();await page.keyboard.press('Space');await expect(remember).toBeChecked();
 await page.locator('#preferences-close').click();await page.reload();
 await page.locator('#palette-dropdown summary').click();await expect(remember).toBeChecked();
 await remember.uncheck();await page.locator('#preferences-close').click();
 await page.goto('/de/epc/');await expect(page.locator('#barcode-caption')).toBeChecked();
 await page.setViewportSize({width:320,height:800});
 await page.evaluate(()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator('#barcode-caption + .storage-switch-track')).toHaveCSS('transition-duration','0s');
});


test('generator pages focus on one format and header navigation returns to localized discovery',async({page})=>{
 for(const [lang,label] of [['de','Generieren'],['en','Generate'],['es','Generar'],['fr','Générer']]){
  // Direct entry must work, without depending on browser history.
  await page.goto(`/${lang}/qrcode/`);
  await expect(page.locator('#generator')).toBeVisible();
  await expect(page.locator('#format-search, #format-category, [data-format-catalog], [data-format]')).toHaveCount(0);
  const back=page.getByRole('banner').getByRole('link',{name:label,exact:true});
  await expect(back).toHaveAttribute('href',`/${lang}/`);await expect(back).toBeVisible();
  await expect(back.locator('svg')).toHaveAttribute('aria-hidden','true');
  await page.setViewportSize({width:320,height:800});
  await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const bounds=await back.boundingBox();expect(bounds!.width).toBeGreaterThanOrEqual(44);expect(bounds!.height).toBeGreaterThanOrEqual(44);
  await back.focus();await expect(back).toHaveCSS('outline-style','solid');
  await page.keyboard.press('Enter');await expect(page).toHaveURL(`/${lang}/`);
  await expect(page.locator('#format-search')).toBeVisible();await expect(page.locator('.header-back')).toHaveCount(0);
 }
});


test('scale slider supports native keyboard navigation, bounds and preview updates',async({page})=>{
 await page.goto('/de/qrcode/');await expect(page.locator('[data-scale-slider]')).toHaveAttribute('data-enhanced','true');
 const slider=page.getByRole('slider',{name:'Modulskalierung',exact:true});
 await expect(slider).toHaveValue('3');await expect(slider).toHaveAttribute('aria-valuetext','3×');
 await page.locator('#use-example').click();await expect(page.locator('#download-png')).toBeEnabled();
 const width=()=>page.locator('#barcode-image').evaluate(async image=>{
  const svg=await(await fetch((image as HTMLImageElement).src)).text();return Number(svg.match(/viewBox="0 0 ([\d.]+)/)![1]);
 });
 const originalWidth=await width();
 await slider.focus();await page.keyboard.press('Home');
 await expect(slider).toHaveValue('1');await expect(page.locator('#barcode-scale-value')).toHaveText('1×');
 await expect(slider).toHaveAttribute('aria-valuetext','1×');
 await expect(page.locator('#download-png')).toBeEnabled();expect(await width()).toBeLessThan(originalWidth);
 expect(await page.locator('#barcode-form').evaluate(form=>new FormData(form as HTMLFormElement).get('scale'))).toBe('1');
 await page.keyboard.press('ArrowLeft');await expect(slider).toHaveValue('1');
 await page.keyboard.press('ArrowRight');await expect(slider).toHaveValue('2');
 await expect(page.locator('#barcode-scale-value')).toHaveText('2×');
 await expect(page.locator('[data-scale-stop="2"]')).toHaveAttribute('data-selected','');
 await page.keyboard.press('End');await page.keyboard.press('ArrowRight');await expect(slider).toHaveValue('4');
 await expect(slider).toHaveCSS('outline-style','solid');
 await page.keyboard.press('Tab');await expect(page.locator('#use-example')).toBeFocused();
 await page.keyboard.press('Tab');await expect(page.locator('#barcode-form button[type=submit]')).toBeFocused();
 await page.locator('#barcode-form').evaluate(form=>(form as HTMLFormElement).reset());
 await expect(slider).toHaveValue('3');await expect(page.locator('#barcode-scale-value')).toHaveText('3×');
 await expect(slider).toHaveAttribute('aria-valuetext','3×');
});

test('scale slider is localized, full width below the toggle and touch friendly',async({page,isMobile})=>{
 for(const [lang,label] of [['de','Modulskalierung'],['en','Module scale'],['es','Escala del módulo'],['fr','Échelle du module']]){
  await page.goto(`/${lang}/qrcode/`);await expect(page.locator('[data-scale-slider]')).toHaveAttribute('data-enhanced','true');
  const slider=page.getByRole('slider',{name:label,exact:true});
  const checkLayout=async()=>{
   const bounds=(await slider.boundingBox())!,toggle=(await page.locator('.caption-choice').boundingBox())!,group=(await page.locator('.barcode-options').boundingBox())!;
   expect(bounds.y).toBeGreaterThan(toggle.y+toggle.height);
   expect(bounds.width).toBeGreaterThan(group.width*.8);expect(bounds.height).toBeGreaterThanOrEqual(44);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  };
  await checkLayout();
  await page.setViewportSize({width:320,height:650});
  await page.evaluate(async()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';document.documentElement.dataset.palette='blue';await document.fonts.ready;});
  await checkLayout();
  const bounds=(await slider.boundingBox())!,position={x:bounds.width/3,y:bounds.height/2};
  if(isMobile)await slider.tap({position});else await slider.click({position});
  await expect(slider).toHaveValue('2');await expect(page.locator('#barcode-scale-value')).toHaveText('2×');
  await expect(slider).toHaveAttribute('aria-valuetext','2×');
 }
});

test('scale slider remains a working native range without JavaScript',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
 await page.route('https://pagead2.googlesyndication.com/**',route=>route.abort());
 await page.goto('http://127.0.0.1:4439/de/qrcode/');
 const slider=page.getByRole('slider',{name:'Modulskalierung',exact:true});
 await expect(slider).toBeVisible();await expect(slider).toHaveValue('3');
 await expect(page.locator('#barcode-scale-value')).toBeHidden();
 await slider.focus();await page.keyboard.press('Home');await expect(slider).toHaveValue('1');
 await context.close();
});


test('GiroCode example fills fictional payment data in all languages and replaces conflicting values',async({page})=>{
 const calls:string[]=[];page.on('request',request=>calls.push(request.url()));
 const examples=new Set<string>();
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/epc/`);
  const example=page.locator('#use-example');await expect(example).toBeEnabled();
  await page.locator('#payment-name').fill('Old recipient');await page.locator('#payment-iban').fill('INVALID');
  await page.locator('#payment-bic').fill('INVALID');await page.locator('#payment-amount').fill('0');
  await page.locator('#payment-message').fill('Old message');await page.locator('#payment-reference').fill('RF18539007547034');
  await page.locator('#barcode-caption').uncheck();
  await page.locator('#barcode-scale').focus();await page.keyboard.press('ArrowLeft');
  await example.click();
  await expect(page.locator('#payment-name')).toHaveValue(/^DEMO - /);await expect(page.locator('#payment-iban')).toHaveValue('DE36000000000000000000');
  await expect(page.locator('#payment-bic')).toHaveValue('DEMODEFFXXX');await expect(page.locator('#payment-amount')).toHaveValue('12.50');
  await expect(page.locator('#payment-reference')).toHaveValue('');await expect(page.locator('#payment-message')).toHaveValue(/^DEMO /);
  await expect(page.locator('#barcode-caption')).not.toBeChecked();await expect(page.locator('#barcode-scale')).toHaveValue('2');
  await expect(page.locator('#download-png')).toBeEnabled();await expect(page.locator('#download-svg')).toBeEnabled();
  expect(await page.locator('#barcode-form').evaluate(form=>(form as HTMLFormElement).checkValidity())).toBe(true);
  const recipient=await page.locator('#payment-name').inputValue(),message=await page.locator('#payment-message').inputValue();examples.add(recipient);
  expect(await decode(page,BarcodeFormat.QR_CODE)).toBe(`BCD\n002\n1\nSCT\nDEMODEFFXXX\n${recipient}\nDE36000000000000000000\nEUR12.50\n\n\n${message}`);
  await page.locator('#build-url').click();await expect(page.locator('#image-urls')).toBeVisible();
  await example.click();await expect(page.locator('#image-urls')).toBeHidden();await expect(page.locator('#download-png')).toBeEnabled();
 }
 expect(examples.size).toBe(4);expect(calls.some(url=>url.includes('/api/v1/barcode/'))).toBe(false);
 expect(await page.evaluate(()=>Object.keys(localStorage))).toHaveLength(0);
});

test('umlauts are drawn in image captions and kept unchanged in QR payloads',async({page})=>{
 await page.goto('/de/qrcode/');
 const source=()=>page.locator('#barcode-image').evaluate(image=>fetch((image as HTMLImageElement).src).then(r=>r.text()));
 const lastPath=(svg:string)=>[...svg.matchAll(/<path\b[^>]*\bd="([^"]*)"/g)].at(-1)![1];
 let composedU='';
 for(const character of 'ÄÖÜäöüß'){
  await page.locator('#barcode-value').fill(character);await page.locator('#barcode-caption').uncheck();
  await page.locator('#barcode-form button[type=submit]').click();await expect(page.locator('#download-png')).toBeEnabled();
  const plain=await source();
  await page.locator('#barcode-caption').check();await expect(page.locator('#download-png')).toBeEnabled();
  const caption=await source();
  expect((caption.match(/<path\b/g)||[]).length,`${character}: a visible caption glyph is required`).toBeGreaterThan((plain.match(/<path\b/g)||[]).length);
  if(character==='ü')composedU=lastPath(caption);
 }
 await page.locator('#barcode-value').fill('u\u0308');await page.locator('#barcode-form button[type=submit]').click();
 await expect(page.locator('#download-png')).toBeEnabled();expect(lastPath(await source())).toBe(composedU);
 expect(await decode(page,BarcodeFormat.QR_CODE)).toBe('u\u0308');
 await page.goto('/de/epc/');await page.locator('#use-example').click();await expect(page.locator('#download-png')).toBeEnabled();
 expect(await decode(page,BarcodeFormat.QR_CODE)).toContain('DEMO - Nicht überweisen');
});

test('wide captions center the code in both browser SVG and API PNG output',async({page})=>{
 for(const type of ['qrcode','epc']){
  const text='Überweisung: ÄÖÜ äöü ß 123456789012345678901234';
  const payment={...paymentExamples.de,message:'DEMO 1234567890123456789012345678901234567890'};
  await page.goto(`/de/${type}/`);
  if(type==='epc'){
   await page.locator('#use-example').click();await page.locator('#payment-message').fill(payment.message);
  }else await page.locator('#barcode-value').fill(text);
  await page.locator('#barcode-caption').uncheck();await page.locator('#barcode-form button[type=submit]').click();await expect(page.locator('#download-png')).toBeEnabled();
  const plainHeight=await page.locator('#barcode-image').evaluate(async image=>{
   const svg=await(await fetch((image as HTMLImageElement).src)).text();return Number(svg.match(/viewBox="0 0 [\d.]+ ([\d.]+)/)![1]);
  });
  await page.locator('#barcode-caption').check();await expect(page.locator('#download-png')).toBeEnabled();
  const plan=planBarcode({type,text,payment,label:true});
  const png=await bwipNode.render(plan.options,captionDrawing(bwipNode.drawingZlibPng(),plan,bwipNode));
  for(const format of ['svg','png']){
   const bounds=await page.locator('#barcode-image').evaluate(async(element,{plainHeight,png,format})=>{
    const source=element as HTMLImageElement;await source.decode();
    const svg=await(await fetch(source.src)).text();const size=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)/)!;
    const image=new Image();image.src=format==='svg'?source.src:`data:image/png;base64,${png}`;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=Number(size[1]);canvas.height=Number(size[2]);
    const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);
    // Only inspect the symbol, not the caption below its original quiet zone.
    const rgba=ctx.getImageData(0,0,canvas.width,plainHeight).data;let left=canvas.width,right=-1;
    for(let i=0;i<rgba.length;i+=4)if(rgba[i]<80&&rgba[i+1]<80&&rgba[i+2]<80){const x=(i/4)%canvas.width;left=Math.min(left,x);right=Math.max(right,x);}
    return {left,right:canvas.width-1-right,width:canvas.width,symbolWidth:right-left+1};
   },{plainHeight,png:png.toString('base64'),format});
   expect(bounds.symbolWidth).toBeGreaterThan(0);expect(bounds.width).toBeGreaterThan(bounds.symbolWidth+72);
   expect(Math.abs(bounds.left-bounds.right),`${type} ${format}: equal side margins`).toBeLessThanOrEqual(1);
  }
  expect(await decode(page,BarcodeFormat.QR_CODE)).toBe(plan.text);
 }
});

test('example data sits bottom left beside generation, with stacked actions on mobile',async({page})=>{
 for(const lang of ['de','en','es','fr'])for(const type of ['qrcode','epc']){
  await page.goto(`/${lang}/${type}/`);await page.evaluate(()=>document.fonts.ready);
  const row=page.locator('.barcode-form-buttons');
  const example=row.locator('#use-example'),generate=row.locator('button[type=submit]');
  await expect(example).toBeEnabled();await expect(generate).toBeEnabled();
  await expect(page.locator('.barcode-form-heading button')).toHaveCount(0);
  const bounds=(await row.boundingBox())!,left=(await example.boundingBox())!,right=(await generate.boundingBox())!;
  expect(Math.abs(left.x-bounds.x)).toBeLessThan(1);
  if(page.viewportSize()!.width>480){
   expect(left.x+left.width).toBeLessThan(right.x);
   expect(Math.abs(left.y+left.height-right.y-right.height)).toBeLessThan(1);
  }else{
   expect(left.y+left.height).toBeLessThan(right.y);
   expect(Math.abs(right.x-bounds.x)).toBeLessThan(1);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 }
});

test('input helpers, appearance settings and generation actions stay grouped on narrow screens',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 for(const lang of ['de','en','es','fr'])for(const type of ['qrcode','epc']){
  await page.goto(`/${lang}/${type}/`);
  await page.evaluate(()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';});
  const helper=page.locator('.barcode-form-actions #use-example');
  await expect(helper).toBeEnabled();
  await page.evaluate(()=>document.fonts.ready);
  const settings=page.locator('#barcode-form fieldset');
  await expect(settings).toHaveAccessibleName(/.+/);
  await expect(settings.getByRole('switch')).toHaveCount(1);
  await expect(settings.getByRole('slider')).toHaveCount(1);
  await expect(page.locator('.barcode-form-actions button[type=submit]')).toBeEnabled();
  const helperBox=(await helper.boundingBox())!,settingsBox=(await settings.boundingBox())!;
  expect(helperBox.y).toBeGreaterThan(settingsBox.y+settingsBox.height);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  for(const button of [helper,page.locator('.barcode-form-actions button[type=submit]')]){
   expect(await button.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
  }
  await helper.click();await expect(page.locator('#download-png')).toBeEnabled();
 }
});

test('inline URL copy controls copy the matching format with localized feedback and fit small screens',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async(value:string)=>{document.documentElement.dataset.lastCopied=value;}}});
 });
 await page.setViewportSize({width:320,height:800});
 for(const lang of ['de','en','es','fr'] as const){
  const t=barcodeText[lang];
  await page.goto(`/${lang}/qrcode/`);await page.locator('#use-example').click();
  await page.evaluate(async()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';await document.fonts.ready;});
  await page.getByRole('button',{name:t.buildUrl,exact:true}).click();
  for(const format of ['png','svg']){
   const label=t.copy.replace('{format}',format.toUpperCase());
   const button=page.getByRole('button',{name:label,exact:true});
   const field=page.locator(`#${format}-url`),value=await field.inputValue();
   expect(new URL(value).pathname).toContain(`qrcode.${format}`);
   await button.focus();await page.keyboard.press('Enter');
   await expect(page.locator('html')).toHaveAttribute('data-last-copied',value);
   await expect(button).toHaveAttribute('data-copied','true');
   await expect(page.locator('#copy-status')).toHaveText(`${format.toUpperCase()}: ${t.copied}`);
   await expect(button.locator('[data-action-icon=check]')).toBeVisible();
   const containerBox=(await button.locator('..').boundingBox())!,buttonBox=(await button.boundingBox())!,fieldBox=(await field.boundingBox())!;
   expect(buttonBox.width).toBeGreaterThanOrEqual(44);expect(buttonBox.height).toBeGreaterThanOrEqual(44);
   expect(buttonBox.x+buttonBox.width).toBeLessThanOrEqual(containerBox.x+containerBox.width);
   expect(fieldBox.x+fieldBox.width).toBeLessThanOrEqual(buttonBox.x);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.locator('#barcode-value').fill('Updated URL');await expect(page.locator('#image-urls')).toBeHidden();
  await expect(page.locator('[data-copy-url][data-copied]')).toHaveCount(0);await expect(page.locator('#copy-status')).toBeEmpty();
 }
});

test('unavailable clipboard selects the matching URL for manual copying',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('clipboard denied');}}});
 });
 await page.goto('/de/epc/');await page.locator('#use-example').click();await page.locator('#build-url').click();
 for(const format of ['png','svg']){
  await page.getByRole('button',{name:`${format.toUpperCase()}-URL kopieren`,exact:true}).click();
  await expect(page.locator('#barcode-toast-message')).toHaveText(barcodeText.de.copyError);
  const field=page.locator(`#${format}-url`);await expect(field).toBeFocused();
  expect(await field.evaluate(element=>{const input=element as HTMLInputElement;return input.selectionStart===0&&input.selectionEnd===input.value.length;})).toBe(true);
  await expect(page.locator('[data-copy-url][data-copied]')).toHaveCount(0);
 }
});

test('API documentation links open a localized navigable reference with examples instead of a text wall',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const lang of ['de','en','es','fr'] as const){
  const d=apiDocs[lang];
  await page.goto(`/${lang}/qrcode/`);
  await page.locator('.barcode-api').getByRole('link',{name:d.link,exact:true}).click();
  await expect(page).toHaveURL(`/${lang}/usage/#api`);
  await expect(page.getByRole('heading',{name:d.endpoint,exact:true})).toBeVisible();
  await expect(page.locator('.api-docs')).toHaveAccessibleName(d.link);
  await expect(page.locator('.api-endpoint')).toContainText('GET');
  await expect(page.locator('[data-api-example]')).toHaveCount(4);await expect(page.locator('.api-docs img')).toHaveCount(0);
  await expect(page.getByRole('banner').locator('[data-tool-mode=generate]')).toHaveAttribute('href',`/${lang}/`);
  await page.setViewportSize({width:320,height:800});
  await page.evaluate(async()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';await document.fonts.ready;});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const nav=page.getByRole('navigation',{name:d.contents,exact:true});
  await nav.getByRole('link',{name:d.generator,exact:true}).click();
  await expect(page).toHaveURL(`/${lang}/usage/#generator-guide`);
  const helper=page.locator('#generator-guide'),text=barcodeText[lang];
  await expect(helper.getByRole('heading',{name:d.generator,exact:true})).toBeVisible();
  await expect(helper.locator('ol li')).toHaveCount(3);
  await expect(helper).toContainText(d.generatorIntro);await expect(helper).toContainText(text.preview);await expect(helper).toContainText(text.buildUrl);
  await expect(helper).toContainText(d.generatorAlternative);await expect(helper).not.toContainText(text.usageIntro);
  await expect(helper.getByRole('link',{name:d.generatorLink,exact:true})).toHaveAttribute('href',`/${lang}/`);
  await expect(helper).not.toContainText(d.sources);
  await nav.getByRole('link',{name:d.responses,exact:true}).click();
  await expect(page).toHaveURL(`/${lang}/usage/#responses`);
  const heading=page.getByRole('heading',{name:d.responses,exact:true});await expect(heading).toBeVisible();
  const headingBox=(await heading.boundingBox())!,headerBox=(await page.getByRole('banner').boundingBox())!;
  expect(headingBox.y).toBeGreaterThanOrEqual(headerBox.y+headerBox.height);
  await expect(page.locator('#responses')).toContainText('invalid_scale');await expect(page.locator('#responses')).toContainText('Retry-After');
  await nav.getByRole('link',{name:d.epc,exact:true}).click();await expect(page).toHaveURL(`/${lang}/usage/#epc`);
  await expect(page.locator('#epc [data-api-example]')).toContainText('DE36000000000000000000');
 }
});


test('the documented no-code workflow builds the same API URLs without making an API request',async({page})=>{
 const calls:string[]=[];page.on('request',request=>calls.push(request.url()));
 for(const lang of ['de','en','es','fr'] as const){
  const d=apiDocs[lang],t=barcodeText[lang];
  await page.goto(`/${lang}/usage/#generator-guide`);
  await page.locator('#generator-guide').getByRole('link',{name:d.generatorLink,exact:true}).click();
  await page.locator('#format-search').fill('qrcode');await page.locator(`[data-format][href="/${lang}/qrcode/"]`).click();
  await page.locator('#barcode-value').fill('Documentation & QR + test');
  await page.getByRole('region',{name:t.preview,exact:true}).getByRole('button',{name:t.buildUrl,exact:true}).click();
  for(const format of ['png','svg']){
   const url=new URL(await page.locator(`#${format}-url`).inputValue());
   expect(url.pathname).toBe(`/api/v1/barcode/qrcode.${format}`);expect(url.searchParams.get('text')).toBe('Documentation & QR + test');
   expect(planBarcode(requestFromQuery('qrcode',url.searchParams)).text).toBe('Documentation & QR + test');
  }
 }
 expect(calls.some(url=>url.includes('/api/v1/barcode/'))).toBe(false);
});

test('documented API requests pass the shared validator and render every localized example',()=>{
 for(const lang of ['en','de','es','fr'] as const)for(const value of Object.values(apiExamples(lang))){
  const url=new URL(value),type=url.pathname.match(/\/([a-z0-9]+)\.(png|svg)$/)![1];
  const plan=planBarcode(requestFromQuery(type,url.searchParams));
  expect(bwipNode.render(plan.options,captionDrawing(bwipNode.drawingSVG(),plan,bwipNode))).toContain('<svg');
 }
});

test('format descriptions explain actual symbologies without the removed generic guide',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const [type,term] of [['qrcode','WLAN'],['ean13','13-stellige'],['epc','Banking-App'],['matrix2of5','linearer Strichcode'],['hibcqrcode','HIBC'],['ean13composite','Composite'],['flattermarken','Buchherstellung']]){
  await page.goto(`/de/${type}/`);
  const guide=page.locator(`[data-format-description="${type}"]`);
  await expect(guide).toContainText(term);await expect(guide).not.toContainText(barcodeText.de.usageIntro);await expect(guide).not.toContainText(barcodeText.de.support);
  await expect(guide.locator('a')).toHaveCount(1);
  const title=await page.locator('h1').innerText();await expect(page).toHaveTitle(`${title} · JackTools.Net`);
  await page.setViewportSize({width:320,height:800});
  await page.evaluate(async()=>{document.documentElement.style.setProperty('--font-scale','1.3');document.documentElement.dataset.theme='dark';await document.fonts.ready;});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 for(const lang of ['en','es','fr']){
  await page.goto(`/${lang}/qrcode/`);await expect(page.locator('[data-format-description]')).toBeVisible();
  await expect(page.locator('[data-format-description]')).not.toContainText(barcodeText[lang as keyof typeof barcodeText].usageIntro);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});


test('successful generation stays quiet while input errors remain visible in every language',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/ean13/`);
  await page.locator('#barcode-value').fill('invalid');await page.locator('#barcode-form button[type=submit]').click();
  const status=page.locator('#barcode-toast-message');
  await expect(status).toHaveAttribute('role','alert');await expect(status).not.toBeEmpty();
  await expect(status).toBeVisible();await expect(page.locator('#download-png')).toBeDisabled();
  await page.locator('#use-example').click();
  await expect(page.locator('#barcode-image')).toBeVisible();await expect(page.locator('#download-png')).toBeEnabled();
  await expect(status).toBeEmpty();await expect(page.locator('#barcode-toast')).toBeHidden();
  expect(await status.evaluate(element=>element.getBoundingClientRect().height)).toBe(0);
  await page.goto(`/${lang}/epc/`);await page.locator('#use-example').click();
  await expect(page.locator('#barcode-image')).toBeVisible();await expect(page.locator('#barcode-status')).toBeEmpty();
 }
});
