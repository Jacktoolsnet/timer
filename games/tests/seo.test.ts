import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {pageSeo} from '../src/lib/seo.ts';
const read=(file:string)=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
const escapeHtml=(value:string)=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
test('play, discovery and instructions have localized, distinct search and social metadata',()=>{
 for(const lang of ['en','de','es','fr'] as const){
  const titles=new Set<string>(),descriptions=new Set<string>();
  for(const route of ['',...['jackdoku','jacktools-robby-quest','jackinvaders','jacktools-racer'].flatMap(game=>[game,game+'-info',game+'-usage'])]){
   const meta=pageSeo(lang,route)!;assert.ok(meta,route);
   const html=read(lang+'/'+(route?route+'/':'')+'index.html');
   assert.ok(html.includes('<title>'+escapeHtml(meta.title+' · JackTools.Net')+'</title>'),route);
   for(const attribute of ['name="description"','property="og:description"','name="twitter:description"'])assert.ok(html.includes(attribute+' content="'+escapeHtml(meta.description)+'"'),route+' '+attribute);
   assert.ok(!titles.has(meta.title),route+' unique title');assert.ok(!descriptions.has(meta.description),route+' unique description');
   assert.ok(meta.description.length>=70&&meta.description.length<=180,route+' concise description');
   assert.ok(!/prototype|Prototyp|prototipo/i.test(meta.description),route+' current features');
   titles.add(meta.title);descriptions.add(meta.description);
   if(route&&!route.endsWith('-info')&&!route.endsWith('-usage')){
    const data=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(match=>JSON.parse(match[1]));
    assert.equal(data.find(schema=>schema['@type']==='VideoGame')?.description,meta.description,route+' schema agrees with metadata');
   }
  }
 }
 assert.equal(pageSeo('de','jackdoku-privacy'),undefined,'legal metadata stays independent');
 assert.equal(pageSeo('en','jacktools-calcu-fighter'),undefined,'unreleased game is not added to public SEO');
});
test('all four languages have canonical, reciprocal alternates and real routes',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['jackdoku/','jackdoku-info/','jackdoku-usage/','jacktools-robby-quest/','jacktools-robby-quest-info/','jacktools-robby-quest-usage/','jackinvaders/','jackinvaders-info/','jackinvaders-usage/','','usage/','jacktools-racer-usage/','jacktools-racer/','jacktools-racer-info/','jacktools-racer-modes/','jacktools-racer-circuits/','jacktools-racer-circuit/','jacktools-racer-speedway/']){
  const path=lang+'/'+route;const html=read(path+'index.html');
  assert.match(html,new RegExp('<html lang="'+lang+'"'));
  assert.ok(html.includes('rel="canonical" href="https://games.jacktools.net/'+path+'"'));
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
  for(const alt of ['en','de','es','fr'])assert.ok(html.includes('hreflang="'+alt+'" href="https://games.jacktools.net/'+alt+'/'+route+'"'));
  assert.equal(html.includes('googlesyndication.com/pagead/js'),false,'all pages are ad-free');
  if(!route.endsWith('usage/')&&!['jacktools-racer-info/','jackinvaders-info/','jacktools-robby-quest-info/','jackdoku-info/'].includes(route))assert.match(html,/application\/ld\+json/);
 }
});
test('legal pages exist, are excluded from sitemap and do not load ads',()=>{
 const sitemap=read('sitemap.xml');assert.equal((sitemap.match(/<loc>/g)||[]).length,existsSync(new URL('../dist/en/jacktools-calcu-fighter/index.html',import.meta.url))?84:72);
 for(const lang of ['de','en'])for(const route of ['legal','privacy','terms','jacktools-racer-privacy','jacktools-racer-terms']){
  const html=read(lang+'/'+route+'/index.html');assert.match(html,/noindex, follow/);assert.ok(!sitemap.includes('/'+route+'/'));assert.ok(!html.includes('googlesyndication.com/pagead/js'));
 }
 for(const lang of ['de','en','es','fr'])for(const prefix of ['jacktools-robby-quest','jackdoku'])for(const kind of ['privacy','terms']){
  const route=prefix+'-'+kind,html=read(lang+'/'+route+'/index.html');
  assert.match(html,/noindex, follow/);assert.ok(!sitemap.includes('/'+route+'/'));assert.ok(!html.includes('googlesyndication.com/pagead/js'));
 }
 assert.match(read('robots.txt'),/Sitemap: https:\/\/games.jacktools.net\/sitemap.xml/);
 assert.ok(!existsSync(new URL('../dist/ads.txt',import.meta.url)));
 assert.ok(existsSync(new URL('../dist/images/jacktools-racer-concept.png',import.meta.url)));
});

test('new game identity is canonical and legacy URLs redirect without being indexed',()=>{
 const sitemap=read('sitemap.xml');assert.ok(!sitemap.includes('neon-apex'));assert.ok(!sitemap.includes('neon-racer'));
 for(const lang of ['en','de','es','fr']){
  const game=read(lang+'/jacktools-racer/index.html');
  assert.ok(game.includes('href="/images/jacktools-racer-mark.svg"'));
  assert.ok(game.includes('JackTools Racer'));assert.ok(!game.includes('Apex'));
  assert.ok(game.includes('name":"JackTools Racer"'));
  assert.ok(read(lang+'/index.html').includes('/'+lang+'/jacktools-racer/'));
  for(const old of ['neon-apex','neon-racer']){
  const legacy=read(lang+'/'+old+'/index.html');
  assert.ok(legacy.includes('noindex, follow'));
  assert.ok(legacy.includes('content="0;url=/'+lang+'/jacktools-racer/"'));
  assert.ok(legacy.includes('href="https://games.jacktools.net/'+lang+'/jacktools-racer/"'));
  assert.ok(!legacy.includes('race-canvas'));
  }
 }
 assert.ok(read('.htaccess').includes('RedirectMatch 301'));
});

test('JackInvaders exposes only the cockpit game and redirects former classic bookmarks',()=>{
 const sitemap=read('sitemap.xml');assert.ok(!sitemap.includes('/jackinvaders-classic/'));
 for(const lang of ['en','de','es','fr']){
  const game=read(lang+'/jackinvaders/index.html'),legacy=read(lang+'/jackinvaders-classic/index.html'),guide=read(lang+'/jackinvaders-usage/index.html');
  assert.ok(game.includes('id="classic-shell"'));assert.ok(!game.includes('id="invaders-shell"'));assert.ok(!game.includes('invaders-modes'));
  assert.match(legacy,/noindex, follow/);assert.ok(legacy.includes('/'+lang+'/jackinvaders/'));assert.match(legacy,/location.replace/);
  assert.ok(!guide.includes('Orbital'));assert.ok(!guide.includes('orbital'));
 }
 assert.ok(!existsSync(new URL('../dist/images/jackinvaders-concept.png',import.meta.url)));
});
