import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import bwipjs from 'bwip-js/node';
import {getDictionary} from '../src/lib/i18n.ts';
import {barcodeText} from '../src/lib/barcode-text.ts';
import {backgroundCopy} from '../../shared/background-copy.ts';
import {qrAssistantIds} from '../src/lib/qr-payload.ts';
import {qrToolsText} from '../src/lib/qr-tools-text.ts';
import {apiDocs} from '../src/lib/api-docs.ts';
const read=(path:string)=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
const formats=[...bwipjs.symbolList.map(f=>f.bcid).filter(id=>!['raw','symbol','swissqrcode'].includes(id)),'epc'];
test('all supported formats have four localized canonical pages and sitemap entries',()=>{
 const sitemap=read('sitemap.xml');assert.equal((sitemap.match(/<loc>/g)||[]).length,(formats.length+3+qrAssistantIds.length)*4);
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`),canonical=`https://barcode.jacktools.net/${lang}/${format}/`;
  assert.ok(html.includes(`lang="${lang}"`),format);assert.ok(html.includes(`href="${canonical}"`),format);
  assert.ok(!html.includes('noindex'),format);assert.ok(sitemap.includes(canonical),format);
  assert.ok(!html.includes('class="quick-formats"'),format);
  const resultStart=html.indexOf('class="barcode-panel barcode-result"'),apiStart=html.indexOf('class="barcode-api"');
  assert.ok(resultStart>0&&apiStart>resultStart,`${lang}/${format}: URL area follows preview within workspace`);
  assert.ok(!html.includes('id="format-search"'));assert.ok(!html.includes('data-format-catalog'));assert.ok(!html.includes('data-format="'));
  const header=html.match(/<header\b[\s\S]*?<\/header>/)![0];
  assert.match(header,new RegExp(`<a[^>]*href="/${lang}/"[^>]*data-tool-mode="generate"[^>]*aria-current="location"`));assert.ok(header.includes('data-action-icon="generate"'));
  assert.match(html,/<h3 id="api-title"/);assert.ok(!html.includes('class="barcode-panel barcode-api"'));
  assert.equal((html.match(/rel="alternate"/g)||[]).length,5);
  assert.ok(html.includes('data-palette="green"'));assert.ok(html.includes('data-style="technical"'));assert.ok(html.includes('data-theme-mode="auto"'));
  assert.equal(html.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'),false);
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]);assert.equal(schema.url,canonical);assert.equal(schema.inLanguage,lang);
 }
});
test('legal policy, licenses, robots and deployment assets are present',()=>{
 for(const lang of ['en','de','es','fr']){
  assert.ok(read(`${lang}/usage/index.html`).includes('/api/v1/barcode/'));
  const licenses=read(`${lang}/licenses/index.html`);assert.ok(licenses.includes('bwip-js'));assert.ok(licenses.includes('Copyright'));assert.ok(licenses.includes('noindex'));
 }
 for(const lang of ['de','en']){assert.ok(read(`${lang}/privacy/index.html`).includes('noindex'));assert.ok(read(`${lang}/legal/index.html`).includes('noindex'));}
 assert.ok(!existsSync(new URL('../dist/es/privacy/',import.meta.url)));
 assert.ok(read('robots.txt').includes('https://barcode.jacktools.net/sitemap.xml'));assert.ok(!existsSync(new URL('../dist/ads.txt',import.meta.url)));assert.ok(read('favicon.svg').includes('viewBox'));
});


test('homepages are localized discovery pages with visible SEO copy, not generators',()=>{
 for(const lang of ['en','de','es','fr']){
  const html=read(`${lang}/index.html`);
  assert.ok(!html.includes('class="header-back"'));
  assert.ok(!html.includes('id="generator"'));assert.ok(!html.includes('id="build-url"'));assert.ok(html.includes('id="format-search"'));
  assert.ok(html.indexOf('id="qr-tools-title"')>html.indexOf('<h1'));
  assert.ok(html.indexOf('id="qr-tools-title"')<html.indexOf('id="format-search"'));
  assert.ok(html.includes('id="more-formats"'));assert.equal((html.match(/data-format="/g)||[]).length,formats.length);
  assert.ok(html.includes('class="format-use"'));assert.ok(html.includes('class="barcode-guide discovery-guide"'));
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]);
  assert.equal(schema['@type'],'CollectionPage');assert.equal(schema.inLanguage,lang);assert.equal(schema.mainEntity.numberOfItems,formats.length);
  assert.equal(schema.mainEntity.itemListElement.length,formats.length);
 }
 const qr=read('de/qrcode/index.html'),ean=read('de/ean13/index.html');
 assert.ok(qr.includes('data-format-purpose'));assert.ok(ean.includes('data-format-purpose'));
 assert.notEqual(qr.match(/name="description" content="([^"]+)"/)?.[1],ean.match(/name="description" content="([^"]+)"/)?.[1]);
});


test('all buttons retain a label and contain decorative SVG icons in every language',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['',...formats,'usage','licenses',...(['en','de'].includes(lang)?['privacy','legal']:[])]){
  const html=read(`${lang}/${route?route+'/':''}index.html`);
  for(const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){
   const [,attributes,body]=match;
   // The shared support dialog deliberately uses a plain-text Continue button.
   if(attributes.includes('data-support-close')&&!body.includes('<svg')){assert.ok(body.replace(/<[^>]*>/g,'').trim());continue;}
   assert.match(body,/<svg\b/,`${lang}/${route}: ${attributes}`);
   assert.match(body,/aria-hidden="true"/,`${lang}/${route}: decorative icon`);
   const label=body.replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/<[^>]*>/g,'').trim();
   assert.ok(label||attributes.includes('aria-label='),`${lang}/${route}: accessible name`);
  }
 }
 for(const [route,icon] of [['qrcode','qr'],['epc','bank'],['code128','barcode'],['datamatrix','matrix'],['isbn','book'],['kix','post']]){
  const html=read('de/index.html'),card=html.match(new RegExp(`<a[^>]*href="/de/${route}/"[^>]*>([\\s\\S]*?)</a>`));
  assert.ok(card,route);assert.ok(card[1].includes(`data-action-icon="${icon}"`),route);
 }
});

test('all page types include a decorative background and a localized, safe motion control',()=>{
 for(const lang of ['en','de','es','fr'] as const)for(const route of ['', 'qrcode/', 'epc/', 'usage/','licenses/']){
  const html=read(`${lang}/${route}index.html`);
  const canvas=html.match(/<canvas\b[^>]*id="ambient-background"[^>]*>/)![0];
  assert.ok(canvas.includes('aria-hidden="true"'));assert.match(canvas,/\bhidden\b/);
  const toggle=html.match(/<input\b[^>]*id="background-motion"[^>]*>/)![0];
  assert.ok(toggle.includes('role="switch"'));assert.match(toggle,/\bdisabled\b/);
  assert.ok(html.includes(backgroundCopy[lang].label));assert.ok(html.includes(backgroundCopy[lang].requires));
 }
});

test('settings and generator checkboxes remain labelled slide switches',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['',...formats,'usage','licenses',...(['en','de'].includes(lang)?['privacy','legal']:[])]){
  const html=read(`${lang}/${route?route+'/':''}index.html`);
  // The optional support dialog has a separate native opt-out checkbox.
  const checkboxes=[...html.matchAll(/<input\b[^>]*type="checkbox"[^>]*>/g)].filter(([input])=>!input.includes('data-support-optout'));
  assert.equal(checkboxes.length,formats.includes(route)?3:2,`${lang}/${route}: switch count`);
  for(const [input] of checkboxes){
   assert.match(input,/role="switch"/,`${lang}/${route}: switch semantics`);
   assert.ok(html.includes(`${input}<span class="storage-switch-track" aria-hidden="true"`),`${lang}/${route}: decorative slide track`);
  }
 }
 assert.match(read('de/epc/index.html'),/<input\b[^>]*id="barcode-caption"[^>]*\bchecked/);
 assert.doesNotMatch(read('de/qrcode/index.html'),/<input\b[^>]*id="barcode-caption"[^>]*\bchecked/);
});


test('UI avoids repeated local-processing notices while preserving URL and privacy explanations',()=>{
 const removedNotices=[
  'Generation and downloads happen in your browser.',
  'Erzeugung und Download erfolgen im Browser.',
  'La generación y la descarga se realizan en tu navegador.',
  'La génération et le téléchargement se font dans votre navigateur.',
  'The generator creates previews and downloads locally in your browser.',
  'Vorschau und Downloads erzeugt der Generator lokal in deinem Browser.',
  'El generador crea las vistas previas y descargas localmente en tu navegador.',
  'Le générateur crée les aperçus et téléchargements localement dans votre navigateur.'
 ];
 for(const lang of ['en','de','es','fr'] as const){
  const t=barcodeText[lang];
  for(const route of ['',...formats]){
   const html=read(`${lang}/${route?route+'/':''}index.html`);
   for(const notice of removedNotices)assert.ok(!html.includes(notice),`${lang}/${route}: redundant notice`);
   if(route)assert.equal(html.split(t.apiWarning).length-1,1,`${lang}/${route}: URL warning retained once`);
  }
  assert.ok(read(`${lang}/usage/index.html`).includes(t.apiWarning),`${lang}: URL documentation retained`);
 }
 assert.ok(read('de/privacy/index.html').includes('Vorschau und PNG-/SVG-Downloads lokal im Browser'));
 assert.ok(read('en/privacy/index.html').includes('previews and PNG/SVG downloads locally in your browser'));
});


test('home category picker has localized options and a progressive native fallback',()=>{
 for(const lang of ['en','de','es','fr'] as const){
  const html=read(`${lang}/index.html`);
  assert.ok(html.includes('data-category-select'));assert.ok(html.includes('data-category-fallback'));
  assert.match(html,/<label id="format-category-label" for="format-category">/);
  assert.match(html,/<select id="format-category">/);
  assert.match(html,/<div class="category-picker" data-category-picker hidden>/);
  assert.ok(html.includes('aria-controls="format-category-options"'));assert.ok(html.includes('aria-expanded="false"'));
  assert.equal((html.match(/role="option"/g)||[]).length,6);
  for(const label of [barcodeText[lang].all,barcodeText[lang].linear,barcodeText[lang].matrix,barcodeText[lang].gs1,barcodeText[lang].postal,barcodeText[lang].payment]){
   assert.ok(html.includes(label.replaceAll('&','&amp;')),label);
  }
 }
});

test('all generators include a labelled native scale slider with four stops',()=>{
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`);
  assert.equal((html.match(/name="scale"/g)||[]).length,1);
  assert.match(html,/<label[^>]*id="barcode-scale-label"[^>]*for="barcode-scale"/);
  assert.match(html,/<input[^>]*id="barcode-scale"[^>]*name="scale"[^>]*type="range"[^>]*min="1"[^>]*max="4"[^>]*step="1"[^>]*value="3"/);
  assert.match(html,/<output[^>]*id="barcode-scale-value"[^>]*for="barcode-scale"[^>]*aria-hidden="true"[^>]*hidden/);
  assert.equal((html.match(/data-scale-stop="/g)||[]).length,4);
  assert.ok(html.includes('data-scale-slider'));assert.ok(!html.includes('data-scale-select'));
  assert.ok(!html.includes('id="barcode-scale-trigger"'));assert.ok(!html.includes('role="listbox"'));
 }
});


test('every format has one localized example button including GiroCode',()=>{
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`);
  assert.equal((html.match(/id="use-example"/g)||[]).length,1,`${lang}/${format}`);
  const button=html.match(/<button[^>]*id="use-example"[^>]*>([\s\S]*?)<\/button>/)![0];
  assert.ok(button.includes('type="button"'));assert.ok(button.includes('data-generator-action'));
  assert.ok(button.includes(barcodeText[lang as keyof typeof barcodeText].example));assert.ok(button.includes('data-action-icon="example"'));
 }
});

test('example and submit buttons share the bottom action area below appearance settings',()=>{
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`);
  const heading=html.match(/<div class="barcode-form-heading">([\s\S]*?)<\/div>/)![1];
  assert.ok(heading.includes('<h2>'));assert.ok(!heading.includes('<button'));
  const settings=html.match(/<fieldset class="barcode-options">([\s\S]*?)<\/fieldset>/)![1];
  assert.match(settings,/<legend>[^<]+<\/legend>/);
  assert.ok(settings.includes('id="barcode-caption"'));assert.ok(settings.includes('name="scale"'));
  const actions=html.match(/<div class="barcode-form-actions">([\s\S]*?)<\/p>/)![1];
  assert.ok(actions.includes('class="barcode-form-buttons"'));assert.ok(actions.includes('id="use-example"'));
  assert.ok(actions.includes('type="submit"'));assert.ok(actions.includes('id="barcode-status"'));
  assert.ok(actions.indexOf('id="use-example"')<actions.indexOf('type="submit"'));
  assert.ok(html.indexOf('class="barcode-options"')<html.indexOf('class="barcode-form-actions"'));
 }
});

test('every generated image URL has its own accessible inline copy control',()=>{
 for(const lang of ['en','de','es','fr'] as const)for(const format of formats){
  const html=read(`${lang}/${format}/index.html`);
  assert.ok(html.includes('class="secondary url-create"'));assert.ok(!html.includes('id="copy-url"'));
  for(const extension of ['png','svg']){
   const label=barcodeText[lang].copy.replace('{format}',extension.toUpperCase());
   assert.ok(html.includes(`data-copy-url="${extension}-url" aria-label="${label}"`),`${lang}/${format}: ${extension}`);
   assert.match(html,new RegExp(`<label for="${extension}-url">${extension.toUpperCase()}</label>\\s*<div class="image-url-input">\\s*<input id="${extension}-url" readonly`));
  }
  assert.match(html,/<p id="copy-status" role="status" aria-live="polite" aria-atomic="true"/);
 }
});

test('API links and localized reference sections describe the URL contract without loading example images',()=>{
 for(const lang of ['en','de','es','fr'] as const){
  const html=read(`${lang}/usage/index.html`);
  for(const id of ['api','parameters','examples','generator-guide','epc','responses','limits','sources']){
   assert.ok(html.includes(`href="#${id}"`));assert.equal((html.match(new RegExp(`id="${id}"`,'g'))||[]).length,1);
  }
  for(const param of ['type','format','text','scale','label','name','iban','bic','amount','message','reference'])assert.ok(html.includes(`<code>${param}</code>`));
  for(const status of ['200','400','404','414','429','503'])assert.ok(html.includes(`<code>${status}</code>`));
  for(const key of ['qrPng','qrSvg','linear','epc'])assert.ok(html.includes(`data-api-example="${key}"`));
  assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(html.includes('URLSearchParams'));
  assert.ok(!html.includes('id="generator"'));assert.ok(!html.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'));
  for(const format of formats){
   const page=read(`${lang}/${format}/index.html`),api=page.match(/<section class="barcode-api"[\s\S]*?<\/section>/)![0];
   assert.match(api,new RegExp(`href="/${lang}/usage/#api"`));
   assert.ok(!api.includes(barcodeText[lang].usageTitle));
  }
 }
});

test('each API example URL has icon-only copy and protected new-tab actions in every language',()=>{
 const decode=(value:string)=>value.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"');
 for(const lang of ['en','de','es','fr'] as const){
  const html=read(`${lang}/usage/index.html`),d=apiDocs[lang];
  for(const key of ['qrPng','qrSvg','linear','epc'] as const){
   const example=decode(html.match(new RegExp(`<figure[^>]*data-api-example="${key}"[\\s\\S]*?<\\/figure>`))![0]);
   const label=key==='epc'?d.epcExample:d[key];
   assert.ok(example.includes(`aria-label="${d.copyExample.replace('{example}',label)}"`));
   assert.ok(example.includes(`aria-label="${d.openExample.replace('{example}',label)}"`));
   assert.ok(example.includes('target="_blank"'));assert.ok(example.includes('rel="noopener noreferrer"'));assert.ok(example.includes('referrerpolicy="no-referrer"'));
   assert.ok(example.includes('data-action-icon="copy"'));assert.ok(example.includes('data-action-icon="external"'));
   assert.ok(example.includes('aria-live="polite"'));
   for(const match of example.matchAll(/<(button|a)\b[^>]*class="api-example-action[^>]*>([\s\S]*?)<\/(?:button|a)>/g)){
    assert.equal(match[2].replace(/<svg\b[\s\S]*?<\/svg>/g,'').trim(),'','Actions must not contain visible text');
   }
  }
 }
});

test('the optional generator guide explains the same API URL builder rather than ordinary downloads',()=>{
 const decode=(value:string)=>value.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"');
 for(const lang of ['en','de','es','fr'] as const){
  const html=read(`${lang}/usage/index.html`),d=apiDocs[lang],t=barcodeText[lang];
  const guide=decode(html.match(/<section id="generator-guide"[\s\S]*?<\/section>/)![0]);
  assert.ok(guide.includes(d.generator));assert.ok(guide.includes(d.generatorIntro));
  assert.equal((guide.match(/<li>/g)||[]).length,3);assert.ok(guide.includes(t.preview));assert.ok(guide.includes(t.buildUrl));
  assert.ok(guide.includes(d.generatorAlternative));assert.ok(guide.includes(d.generatorLink));assert.ok(guide.includes(`href="/${lang}/"`));
  assert.ok(!guide.includes(t.usageIntro));assert.ok(!guide.includes('{preview}'));assert.ok(!guide.includes('{action}'));assert.ok(!guide.includes(d.sources));
  assert.ok(html.indexOf('id="examples"')<html.indexOf('id="generator-guide"'));assert.ok(html.indexOf('id="generator-guide"')<html.indexOf('id="epc"'));
 }
});

test('all format pages replace the generic guide with crawlable format-specific text and matching SEO metadata',()=>{
 const decode=(value:string)=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');
 for(const lang of ['en','de','es','fr'] as const){
  const titles=new Set<string>(),descriptions=new Set<string>(),bodies=new Set<string>();
  for(const format of formats){
   const html=read(`${lang}/${format}/index.html`),title=decode(html.match(/<title>(.*?)<\/title>/s)![1]);
   const description=decode(html.match(/name="description" content="([^"]*)"/)![1]);
   const heading=decode(html.match(/<h1>(.*?)<\/h1>/s)![1]);
   const guide=html.match(/<section class="barcode-guide format-guide"[\s\S]*?<\/section>/)![0];
   titles.add(title);descriptions.add(description);bodies.add(guide);
   assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.equal(title,heading+' · JackTools.Net');
   assert.ok(guide.includes(`data-format-description="${format}"`));assert.ok(guide.includes('id="format-description-title"'));
   assert.ok(!guide.includes(barcodeText[lang].usageIntro));assert.ok(!guide.includes(barcodeText[lang].support));
   assert.ok(!guide.includes(`href="/${lang}/usage/"`));assert.ok(!guide.includes('Gültigen Wert eingeben, den Code ansehen'));
   assert.ok(!html.includes(barcodeText[lang].support));
   assert.equal(decode(html.match(/property="og:description" content="([^"]*)"/)![1]),description);
   assert.equal(decode(html.match(/name="twitter:description" content="([^"]*)"/)![1]),description);
   const schemas=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(match=>JSON.parse(match[1]));
   const application=schemas.find(schema=>schema['@type']==='WebApplication');
   assert.equal(application.description,description);assert.equal(application.name,heading);assert.equal(application.about.termCode,format);
   assert.ok(application.about.description.length>150);
   const breadcrumbs=schemas.find(schema=>schema['@type']==='BreadcrumbList');
   assert.equal(breadcrumbs.itemListElement.length,2);
   assert.equal(breadcrumbs.itemListElement[0].item,`https://barcode.jacktools.net/${lang}/`);
   assert.equal(breadcrumbs.itemListElement[1].item,`https://barcode.jacktools.net/${lang}/${format}/`);
  }
  assert.equal(titles.size,109);assert.equal(descriptions.size,109);assert.equal(bodies.size,109);
 }
});


test('QR assistants and image reader have localized SEO, discovery links and canonical sitemap entries',()=>{
 const sitemap=read('sitemap.xml');
 for(const lang of ['en','de','es','fr'] as const){
  const t=qrToolsText[lang],home=read(`${lang}/index.html`);
  for(const route of [...qrAssistantIds,'read'] as const){
   const html=read(`${lang}/${route}/index.html`),copy=route==='read'?t.reader:t.pages[route];
   const canonical=`https://barcode.jacktools.net/${lang}/${route}/`;
   assert.ok(home.includes(`href="/${lang}/${route}/"`));assert.ok(sitemap.includes(canonical));
   assert.ok(html.includes(`href="${canonical}"`));assert.ok(html.includes(copy.title.replaceAll('&','&amp;')));
   assert.equal((html.match(/rel="alternate"/g)||[]).length,5);
   assert.ok(html.includes(copy.guide));assert.ok(!html.includes('noindex'));
   assert.ok(!html.includes('id="format-search"'));
   const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]);
   assert.equal(schema.url,canonical);assert.equal(schema.inLanguage,lang);
   if(route!=='read')assert.ok(html.includes(`data-assistant="${route}"`));
  }
  assert.ok(read(`${lang}/licenses/index.html`).includes('zxing-wasm'));assert.ok(read(`${lang}/licenses/index.html`).includes('ZXING-READER-NOTICES.txt'));
 }
});


test('all pages expose native generate and scan navigation with localized labels and current section',()=>{
 for(const lang of ['en','de','es','fr'] as const){
  const t=getDictionary(lang);
  for(const route of ['',...formats,...qrAssistantIds,'read','usage','licenses',...(['en','de'].includes(lang)?['privacy','legal']:[])]){
   const html=read(`${lang}/${route?route+'/':''}index.html`),nav=html.match(/<nav class="tool-navigation"[\s\S]*?<\/nav>/)![0];
   assert.ok(nav.includes(t.toolsNavigation));assert.ok(nav.includes(t.generateMode));assert.ok(nav.includes(t.scanMode));
   assert.ok(nav.includes(`href="/${lang}/"`));assert.ok(nav.includes(`href="/${lang}/read/"`));
   assert.ok(nav.includes('data-action-icon="generate"'));assert.ok(nav.includes('data-action-icon="scan"'));
   assert.equal((nav.match(/aria-current=/g)||[]).length,['usage','licenses','privacy','legal'].includes(route)?0:1);
   assert.ok(!html.includes('class="header-back"'));
  }
 }
});

test('camera scanning is opt-in in server-rendered pages and privacy describes local video-only access',()=>{
 for(const lang of ['en','de','es','fr']){
  const html=read(`${lang}/read/index.html`);
  assert.match(html,/<button[^>]*id="reader-camera-start"[^>]*\bdisabled/);
  assert.match(html,/<button[^>]*id="reader-camera-stop"[^>]*\bdisabled/);
  const video=html.match(/<video\b[^>]*id="reader-video"[^>]*>/)![0];
  assert.match(video,/\bmuted/);assert.match(video,/\bplaysinline/);assert.doesNotMatch(video,/\bsrc=/);
 }
 assert.ok(read('de/privacy/index.html').includes('erst nach Klick auf „Kamera starten“'));
 assert.ok(read('en/privacy/index.html').includes('without audio capture, video recording or uploads'));
});

test('QR assistants expose GiroCode as a native bank-icon link on discovery and QR generator pages',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['','qrcode/']){
  const html=read(`${lang}/${route}index.html`);
  const section=html.match(/<section\b[^>]*aria-labelledby="qr-tools-title"[^>]*>[\s\S]*?<\/section>/)![0];
  assert.equal((section.match(/class="qr-tool-card"/g)||[]).length,6);
  const card=section.match(new RegExp(`<a href="/${lang}/epc/"[^>]*>[\\s\\S]*?</a>`))![0];
  assert.ok(card.includes('data-action-icon="bank"'));assert.ok(card.includes('GiroCode'));
 }
});

test('all Barcode introductions omit the redundant brand eyebrow and retain one descriptive H1',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['',...formats,...qrAssistantIds,'read','usage']){
  const html=read(`${lang}/${route?route+'/':''}index.html`);
  assert.ok(!html.includes('JACKTOOLS.NET / BARCODE'),`${lang}/${route}: no repeated brand heading`);
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1,`${lang}/${route}: one H1`);
 }
});
