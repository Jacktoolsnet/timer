import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=(lang:string,route:string)=>readFileSync(new URL(`../dist/${lang}/${route}/index.html`,import.meta.url),'utf8');
const article=(lang:string,route:string)=>html(lang,route).match(/<article class="legal-page">([\s\S]*?)<\/article>/)![1];
test('portal privacy and terms disclose website functions without embedding racer obligations',()=>{
 for(const lang of ['de','en']){
  const privacy=article(lang,'privacy');assert.match(privacy,/backend\.jacktools\.net/);
  assert.match(privacy,/jacktools\.games\.appearance\.v1/);
  assert.doesNotMatch(privacy,/jacktools\.neon-racer\.records|jacktools\.racer\.entry-confirmation/);
  assert.doesNotMatch(privacy,/<h3>[^<]*(?:JackTools Racer|Prüfticket|verification ticket)/);
  const terms=article(lang,'terms');assert.doesNotMatch(terms,/(?:ab 18|aged 18|Rennstart|Starting a race)/);
  for(const kind of ['privacy','terms','usage'])assert.ok(terms.includes(`/jacktools-racer-${kind}/`));
 }
});
test('racer documents cover game processing and both race modes, with valid cross-links',()=>{
 for(const lang of ['de','en']){
  const privacy=article(lang,'jacktools-racer-privacy');
  for(const key of ['jacktools.racer.entry-confirmation.v1','jacktools.neon-racer.records.v1','backend.jacktools.net'])assert.ok(privacy.includes(key));
  assert.match(privacy,lang==='de'?/15-minütigen/:/15-minute/);
  assert.match(privacy,lang==='de'?/24 Stunden/:/24 hours/);
  assert.doesNotMatch(privacy,/für drei vollständig|for three completed/);
  const terms=article(lang,'jacktools-racer-terms');assert.match(terms,lang==='de'?/ab 18/:/aged 18/);
  assert.match(terms,lang==='de'?/öffentlichen Straßenverkehr/:/public roads/);
  for(const route of ['privacy','terms','usage'])assert.ok(privacy.includes(`/${lang}/${route}/`));
 }
 for(const lang of ['de','en','es','fr']){
  const legalLang=lang==='de'?'de':'en';
  const usage=article(lang,'jacktools-racer-usage');assert.match(usage,/JackTools Racer/);
  for(const route of ['jacktools-racer','jacktools-racer-circuit','jacktools-racer-speedway']){
   const game=html(lang,route);for(const kind of ['privacy','terms'])assert.ok(game.includes(`/${legalLang}/jacktools-racer-${kind}/`));
   assert.ok(game.includes(`/${lang}/jacktools-racer-usage/`));
   assert.ok(game.includes(`/${lang}/jacktools-racer-info/`));
  }
  const info=html(lang,'jacktools-racer-info');assert.ok(info.includes(`/${legalLang}/jacktools-racer-privacy/`));
 }
});

test('Games reuses the Clock advertising notice without development/build instructions',()=>{
 const source=readFileSync(new URL('../src/components/PrivacyContent.astro',import.meta.url),'utf8');
 const clock=readFileSync(new URL('../../clock/src/components/PrivacyContent.astro',import.meta.url),'utf8');
 for(const component of [source,clock])assert.match(component,/import AdvertisingPrivacy from '\.\.\/\.\.\/\.\.\/shared\/AdvertisingPrivacy\.astro'/);
 assert.match(source,/<AdvertisingPrivacy de=\{de\} focusAvailable=\{false\} \/>/);
 assert.doesNotMatch(source,/import\.meta\.env|adsensePlacement|adsEnabled/);
 for(const lang of ['de','en'])for(const route of ['privacy','jacktools-racer-privacy']){
  const content=article(lang,route);
  assert.match(content,lang==='de'?/Wir verwenden Google AdSense von Google Ireland Limited/:/We use Google AdSense provided by Google Ireland Limited/);
  for(const link of ['https://policies.google.com/technologies/ads','https://policies.google.com/privacy','https://myadcenter.google.com/'])assert.ok(content.includes(link));
  assert.match(content,lang==='de'?/Google stellt die regionalen Einwilligungs- und Datenschutznachrichten bereit/:/Google provides regional consent and privacy messages/);
  assert.doesNotMatch(content,/lokalen Entwicklungsansicht|lokalen Vorschau|Produktions-Build|AdSense-Konto|local development|local preview|production build|AdSense account|Fokusansicht|focus view/);
  assert.doesNotMatch(html(lang,route),/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/);
 }
});
