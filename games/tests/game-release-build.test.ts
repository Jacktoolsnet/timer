import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {CALCU_FIGHTER_ROUTES} from '../src/lib/game-release.ts';
const dist=new URL('../dist/',import.meta.url),read=(path:string)=>readFileSync(new URL(path,dist),'utf8');
const released=existsSync(new URL('en/jacktools-calcu-fighter/index.html',dist));
test('built catalogs, structured data and all translated CalcuFighter routes agree with the publication state',()=>{
 for(const lang of ['en','de','es','fr']){
  const html=read(lang+'/index.html');assert.equal(html.includes('aria-label="JackTools CalcuFighter"'),released);assert.equal(html.includes('href="/'+lang+'/jacktools-calcu-fighter/"'),released);
  const schemas=[...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(match=>JSON.parse(match[1])),catalog=schemas.find(s=>s['@type']==='CollectionPage');assert.ok(catalog);
  assert.equal(catalog.mainEntity.numberOfItems,released?5:4);assert.equal(catalog.mainEntity.itemListElement.length,released?5:4);assert.equal(catalog.mainEntity.itemListElement.some((item:{name:string})=>item.name==='JackTools CalcuFighter'),released);
  for(const [i,item] of catalog.mainEntity.itemListElement.entries())assert.equal(item.position,i+1);
  for(const route of CALCU_FIGHTER_ROUTES)assert.equal(existsSync(new URL(lang+'/'+route+'/index.html',dist)),released,lang+'/'+route);
  for(const route of ['jacktools-racer','jackinvaders','jackdoku','jacktools-robby-quest'])assert.ok(existsSync(new URL(lang+'/'+route+'/index.html',dist)));
 }
});
test('built sitemap and IndexNow advertise only published CalcuFighter pages, never its legal documents',()=>{
 const sitemap=read('sitemap.xml'),entries=JSON.parse(read('indexnow-manifest.json')).entries as {url:string}[];
 assert.equal(entries.filter(entry=>entry.url.includes('/jacktools-calcu-fighter')).length,released?12:0);
 for(const lang of ['en','de','es','fr'])for(const route of CALCU_FIGHTER_ROUTES){const expected=released&&!route.endsWith('-privacy')&&!route.endsWith('-terms');assert.equal(sitemap.includes('https://games.jacktools.net/'+lang+'/'+route+'/'),expected);}
});
test('built assets and stale-deployment Apache guards match publication, while development assets remain untouched',()=>{
 for(const path of ['images/calcu-fighter/','audio/calcu-fighter/']){assert.equal(existsSync(new URL(path,dist)),released);assert.ok(existsSync(new URL('../public/'+path,import.meta.url)));}
 assert.equal(read('.htaccess').includes('BEGIN JackTools CalcuFighter release gate'),!released);assert.match(read('.htaccess'),/RedirectMatch 301/);
});
