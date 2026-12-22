import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=(file:string)=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8');
test('all four languages have canonical, reciprocal alternates and real routes',()=>{
 for(const lang of ['en','de','es','fr'])for(const route of ['jacktools-robby-quest/','jacktools-robby-quest-info/','jacktools-robby-quest-usage/','jackinvaders/','jackinvaders-info/','jackinvaders-usage/','','usage/','jacktools-racer-usage/','jacktools-racer/','jacktools-racer-info/','jacktools-racer-modes/','jacktools-racer-circuits/','jacktools-racer-circuit/','jacktools-racer-speedway/']){
  const path=lang+'/'+route;const html=read(path+'index.html');
  assert.match(html,new RegExp('<html lang="'+lang+'"'));
  assert.ok(html.includes('rel="canonical" href="https://games.jacktools.net/'+path+'"'));
  assert.equal((html.match(/<h1(?:\s|>)/g)||[]).length,1);
  for(const alt of ['en','de','es','fr'])assert.ok(html.includes('hreflang="'+alt+'" href="https://games.jacktools.net/'+alt+'/'+route+'"'));
  assert.equal(html.includes('googlesyndication.com/pagead/js'),!['jackinvaders-usage/','jacktools-racer-usage/','jacktools-robby-quest-usage/'].includes(route),'public content pages use the standard Google tag; legal documents remain untagged');
  if(!route.endsWith('usage/')&&!['jacktools-racer-info/','jackinvaders-info/','jacktools-robby-quest-info/'].includes(route))assert.match(html,/application\/ld\+json/);
 }
});
test('legal pages exist, are excluded from sitemap and do not load ads',()=>{
 const sitemap=read('sitemap.xml');assert.equal((sitemap.match(/<loc>/g)||[]).length,60);
 for(const lang of ['de','en'])for(const route of ['legal','privacy','terms','jacktools-racer-privacy','jacktools-racer-terms']){
  const html=read(lang+'/'+route+'/index.html');assert.match(html,/noindex, follow/);assert.ok(!sitemap.includes('/'+route+'/'));assert.ok(!html.includes('googlesyndication.com/pagead/js'));
 }
 for(const lang of ['de','en','es','fr'])for(const kind of ['privacy','terms']){
  const route='jacktools-robby-quest-'+kind,html=read(lang+'/'+route+'/index.html');
  assert.match(html,/noindex, follow/);assert.ok(!sitemap.includes('/'+route+'/'));assert.ok(!html.includes('googlesyndication.com/pagead/js'));
 }
 assert.match(read('robots.txt'),/Sitemap: https:\/\/games.jacktools.net\/sitemap.xml/);
 assert.match(read('ads.txt'),/pub-5182500947872057/);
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
