import {test,expect} from '@playwright/test';
import {localizedGuides} from '../src/lib/guide-copy';
import {companyTranslator} from '../src/lib/company-copy';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 // Barcode is the final tool spotlight; exercise normal random selection, not a manually inserted template.
 await page.addInitScript(()=>{Math.random=()=>.999;});
});

test('Barcode has localized guide and tool actions, a real preview, a spotlight and structured data',async({page})=>{
 const requests:string[]=[];page.on('request',request=>requests.push(request.url()));
 for(const lang of ['de','en','es','fr'] as const){
  const t=companyTranslator(lang);const response=await page.goto(`/${lang}/`);
  const card=page.locator('#barcode'),hero=page.locator('#company-spotlight');
  await expect(card).toBeVisible();await expect(card.getByRole('heading')).toHaveText(t('Barcode & QR-Codes'));
  await expect(card.getByRole('link',{name:t('Barcode öffnen'),exact:true})).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/`);
  await expect(card.locator('.timer-guide-link')).toHaveText(t('Anleitung'));await expect(card.locator('.timer-guide-link')).toHaveAttribute('href',`/${lang}/tools/barcode/`);
  await expect(hero).toHaveAttribute('data-tool','barcode');await expect(hero.locator('h2')).toHaveText(t('Barcodes & QR-Codes erzeugen und scannen'));
  await expect(hero.locator('.text-link')).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/`);
  await expect(card.getByRole('img')).toHaveAccessibleName(t('Statische Vorschau von Barcode: QR-Code und Code 128'));
  for(const image of await page.locator('#barcode .company-barcode-scene img,#company-spotlight .company-barcode-scene img').all()){
   await expect.poll(()=>image.evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>0)).toBe(true);
  }
  const html=await response!.text();expect(html).toContain(`href="/${lang}/tools/barcode/"`);
  // Read only the homepage's ItemList, not other schema blocks from nested content.
  const tools=await page.locator('main script[type="application/ld+json"]').evaluateAll(elements=>elements.flatMap(el=>JSON.parse(el.textContent!)['@graph']||[]).find(entry=>entry['@id']?.endsWith('/#tools')));
  expect(tools.itemListElement).toHaveLength(9);
  expect(tools.itemListElement).toContainEqual({ '@type':'ListItem',position:8,name:t('Barcode- und QR-Code-Generator'),url:`https://barcode.jacktools.net/${lang}/`});
  await page.locator('[data-header-section=games]').click();await expect(hero).toHaveAttribute('data-catalogue','games');await expect(card).toBeHidden();
  await page.locator('[data-header-section=tools]').click();await expect(hero).toHaveAttribute('data-tool','barcode');await expect(card).toBeVisible();
 }
 expect(requests.some(url=>url.includes('bwip')||url.includes('zxing')||url.includes('/api/v1/barcode/'))).toBe(false);
});

test('Barcode card and spotlight preview fit themes, styles and narrow screens with matching buttons',async({page})=>{
 await page.goto('/de/');await expect(page.locator('#company-spotlight')).toHaveAttribute('data-tool','barcode');
 for(const theme of ['light','dark'])for(const style of ['technical','minimal','warm','soft']){
  await page.evaluate(({theme,style})=>{document.documentElement.dataset.theme=theme;document.documentElement.dataset.style=style;document.documentElement.style.setProperty('--font-scale','1.3');},{theme,style});
  for(const width of [1440,1024,820,390,320]){
   await page.setViewportSize({width,height:900});const preview=page.locator('#barcode .timer-preview');await expect(preview).toBeVisible();
   const frame=(await preview.boundingBox())!,scene=(await preview.locator('.company-barcode-scene').boundingBox())!;
   expect(scene.x).toBeGreaterThanOrEqual(frame.x);expect(scene.x+scene.width).toBeLessThanOrEqual(frame.x+frame.width+1);
   expect(scene.y).toBeGreaterThanOrEqual(frame.y);expect(scene.y+scene.height).toBeLessThanOrEqual(frame.y+frame.height+1);
   const buttons=page.locator('#barcode .timer-card-actions a'),a=(await buttons.nth(0).boundingBox())!,b=(await buttons.nth(1).boundingBox())!;
   expect(Math.abs(a.width-b.width)).toBeLessThan(1);expect(b.y).toBeGreaterThan(a.y+a.height);expect(a.height).toBeGreaterThanOrEqual(44);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});

test('Barcode remains a complete, localized catalogue entry without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{
  const page=await context.newPage();
  for(const lang of ['de','en','es','fr'] as const){
   await page.goto(`${baseURL}/${lang}/`);const card=page.locator('#barcode');await expect(card).toBeVisible();
   await expect(card.locator('a')).toHaveCount(2);await expect(card.locator('img')).toHaveCount(2);
   await expect(card.locator('a.tool-open')).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/`);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }finally{await context.close();}
});

test('Barcode guide matches the other guides, links to scanner and API, and has localized screenshots and SEO',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/`);await page.locator('#barcode .timer-guide-link').click();
  await expect(page).toHaveURL(`/${lang}/tools/barcode/`);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://jacktools.net/${lang}/tools/barcode/`);
  await expect(page.locator('.guide-header-action')).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/`);
  await expect(page.locator('#scannen a')).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/read/`);
  await expect(page.locator('#bild-api a')).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/usage/`);
  await expect(page.locator('.timer-gallery-thumb')).toHaveCount(8);
  await expect(page.locator('.guide-toc a')).toHaveCount(8);
  await expect(page.locator('#fragen details')).toHaveCount(localizedGuides(lang).find(guide=>guide.slug==='barcode')!.faq.length);
  await expect(page.locator('.guide-end .end-links a').first()).toHaveAttribute('href',`/${lang}/#barcode`);
  await page.setViewportSize({width:320,height:900});await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
