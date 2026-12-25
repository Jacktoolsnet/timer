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
