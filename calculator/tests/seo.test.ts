import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calculatorSeo} from '../src/lib/seo.ts';
import {calculatorText} from '../src/lib/calculator-text.ts';
test('all four calculator search/intro copies describe functionality, not the poetic slogan or pricing',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const seo=calculatorSeo[lang];assert.equal(seo.title,seo.heading+' '+seo.accent);
  assert.ok(seo.description.includes('JSON')&&seo.description.includes('CSV')&&seo.description.includes('PDF'));
  assert.notEqual(seo.description,calculatorText[lang].intro);
  assert.ok(!/^(kostenlos|free|gratis|gratuit|werbefrei|privacy)/i.test(seo.title));
 }
 const component=readFileSync(new URL('../src/components/CalculatorPage.astro',import.meta.url),'utf8');
 assert.ok(component.includes('title={seo.title} description={seo.description}'));
 assert.ok(component.includes('class="intro-copy">{seo.description}'));
 assert.ok(component.includes('<h2 id="print-title">'));
});
