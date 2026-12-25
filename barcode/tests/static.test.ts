import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import bwipjs from 'bwip-js/node';
const read=(path:string)=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
const formats=[...bwipjs.symbolList.map(f=>f.bcid).filter(id=>!['raw','symbol','swissqrcode'].includes(id)),'epc'];
test('all supported formats have four localized canonical pages and sitemap entries',()=>{
 const sitemap=read('sitemap.xml');assert.equal((sitemap.match(/<loc>/g)||[]).length,(formats.length+2)*4);
 for(const lang of ['en','de','es','fr'])for(const format of formats){
  const html=read(`${lang}/${format}/index.html`),canonical=`https://barcode.jacktools.net/${lang}/${format}/`;
  assert.ok(html.includes(`lang="${lang}"`),format);assert.ok(html.includes(`href="${canonical}"`),format);
  assert.ok(!html.includes('noindex'),format);assert.ok(sitemap.includes(canonical),format);
  assert.ok(!html.includes('class="quick-formats"'),format);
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
