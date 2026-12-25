import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import bwipjs from 'bwip-js/node';
import {barcodeText} from '../src/lib/barcode-text.ts';
const read=(path:string)=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
const formats=[...bwipjs.symbolList.map(f=>f.bcid).filter(id=>!['raw','symbol','swissqrcode'].includes(id)),'epc'];
test('all supported formats have four localized canonical pages and sitemap entries',()=>{
 const sitemap=read('sitemap.xml');assert.equal((sitemap.match(/<loc>/g)||[]).length,(formats.length+2)*4);
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`),canonical=`https://barcode.jacktools.net/${lang}/${format}/`;
  assert.ok(html.includes(`lang="${lang}"`),format);assert.ok(html.includes(`href="${canonical}"`),format);
  assert.ok(!html.includes('noindex'),format);assert.ok(sitemap.includes(canonical),format);
  assert.ok(!html.includes('class="quick-formats"'),format);
  const resultStart=html.indexOf('class="barcode-panel barcode-result"'),apiStart=html.indexOf('class="barcode-api"');
  assert.ok(resultStart>0&&apiStart>resultStart,`${lang}/${format}: URL area follows preview within workspace`);
  assert.ok(!html.includes('id="format-search"'));assert.ok(!html.includes('data-format-catalog'));assert.ok(!html.includes('data-format="'));
  const header=html.match(/<header\b[\s\S]*?<\/header>/)![0];
  assert.match(header,new RegExp(`<a[^>]*class="header-back"[^>]*href="/${lang}/"`));assert.ok(header.includes('data-action-icon="back"'));
  assert.match(html,/<h3 id="api-title"/);assert.ok(!html.includes('class="barcode-panel barcode-api"'));
  assert.equal((html.match(/rel="alternate"/g)||[]).length,5);
  assert.ok(html.includes('data-palette="green"'));assert.ok(html.includes('data-style="technical"'));assert.ok(html.includes('data-theme-mode="auto"'));
  assert.equal(html.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'),format!=='epc');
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
 assert.ok(read('robots.txt').includes('https://barcode.jacktools.net/sitemap.xml'));assert.ok(read('ads.txt').includes('pub-5182500947872057'));assert.ok(read('favicon.svg').includes('viewBox'));
});


test('homepages are localized discovery pages with visible SEO copy, not generators',()=>{
 for(const lang of ['en','de','es','fr']){
  const html=read(`${lang}/index.html`);
  assert.ok(!html.includes('class="header-back"'));
  assert.ok(!html.includes('id="generator"'));assert.ok(!html.includes('id="build-url"'));assert.ok(html.includes('id="format-search"'));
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

test('all checkbox inputs are presented as labelled slide switches',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['',...formats,'usage','licenses',...(['en','de'].includes(lang)?['privacy','legal']:[])]){
  const html=read(`${lang}/${route?route+'/':''}index.html`);
  const checkboxes=[...html.matchAll(/<input\b[^>]*type="checkbox"[^>]*>/g)];
  assert.equal(checkboxes.length,formats.includes(route)?2:1,`${lang}/${route}: switch count`);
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
  assert.doesNotMatch(t.ready,/local|lokal/i);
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


test('all generators include scale options with accessible labels and native form fallback',()=>{
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`);
  assert.equal((html.match(/name="scale"/g)||[]).length,1);
  assert.equal((html.match(/role="option"/g)||[]).length,4);
  assert.match(html,/<label[^>]*id="barcode-scale-label"[^>]*for="barcode-scale"/);
  assert.match(html,/<button[^>]*type="button"[^>]*role="combobox"[^>]*aria-labelledby="barcode-scale-label"[^>]*aria-controls="barcode-scale-options"/);
  assert.ok(html.includes('data-scale-native'));assert.ok(html.includes('data-scale-control hidden'));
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
