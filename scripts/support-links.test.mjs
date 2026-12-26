import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const projects='company timer clock metronome stopwatch breathe relax calculator scenescript lava games barcode sound'.split(' ');
for(const project of projects)test(`${project}: support stays in the existing footer and privacy notice`,()=>{
 const layout=read(`${project}/src/layouts/Layout.astro`);
 assert.match(layout,/<footer class="site-footer">[\s\S]*?<SupportLink lang=\{lang\}\/>([\s\S]*?)<\/footer>/);
 assert.equal((layout.match(/<SupportLink /g)||[]).length,1);
 assert.match(layout,/<div class="footer-support"><SupportLink lang=\{lang\}\/><\/div>/);
 assert.doesNotMatch(layout,/<a class="footer-brand"/);
 assert.match(read(`${project}/src/components/PrivacyContent.astro`),/<SupportPrivacy lang=\{de\?'de':'en'\}\/>/);
});
test('shared link is static, accessible and does not embed third-party resources',()=>{
 const source=read('shared/SupportLink.astro');
 assert.match(source,/href="https:\/\/buymeacoffee.com\/jacktoolsnet"/);
 for(const attr of ['target="_blank"','rel="noopener noreferrer"','referrerpolicy="no-referrer"','data-astro-prefetch="false"','<svg','focus-visible'])assert.ok(source.includes(attr),attr);
 assert.doesNotMatch(source,/<script|<iframe|<img|<link|fetch\(|localStorage|on(click|load)=/i);
 const copy=JSON.parse(read('shared/support-copy.json'));
 assert.deepEqual(Object.keys(copy),['de','en','es','fr']);
 for(const t of Object.values(copy))for(const field of ['label','coffee','newTab','heading','body','privacy'])assert.ok(t[field]?.length>5,field);
});
test('Company has one personal support section without replacing full-width feedback',()=>{
 const about=read('company/src/components/AboutJackTools.astro');
 assert.match(about,/class="about-support"/);assert.match(about,/<SupportLink lang=\{lang\} personal\/>/);
 assert.match(about,/class="about-feedback"/);
});
test('NullTopic translates the owned footer and preserves exact prior legal editions',()=>{
 assert.match(read('nulltopic/frontend/src/components/Layout.astro'),/<SupportLink lang="en"\/>/);
 for(const lang of ['de','es','fr']){
  const copy=JSON.parse(read(`nulltopic/frontend/src/lib/locales/${lang}.json`));
  assert.ok(copy['Support JackTools']);assert.ok(copy['Opens Buy Me a Coffee in a new tab.']);
 }
 for(const name of ['visitor','operator','agent']){
  const path=name==='agent'?'agent-privacy-copy':'%s-legal-copy'.replace('%s',name);
  const now=JSON.parse(read(`nulltopic/frontend/src/lib/${path}.json`));
  const before=JSON.parse(read(`nulltopic/docs/legal-archive/${name}-copy-2026-12-26-before-support-link.json`));
  if(name!=='agent')assert.deepEqual(now.terms,before.terms);
  const current=name==='agent'?now:now.privacy,old=name==='agent'?before:before.privacy;
  for(const lang of ['de','en']){
   assert.deepEqual(current[lang].sections.slice(0,-1),old[lang].sections);
   assert.match(current[lang].sections.at(-1).paragraphs[0],/Buy Me a Coffee/);
  }
 }
});
