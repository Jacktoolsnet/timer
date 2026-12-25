import {test} from 'node:test';
import assert from 'node:assert/strict';
import {apiDocs,apiExamples,DEFAULT_BARCODE_API} from '../src/lib/api-docs.ts';
import {paymentExamples} from '../src/lib/barcode-examples.ts';

test('documented requests use stable output paths and fictional EPC data',()=>{
 for(const lang of ['en','de','es','fr'] as const){
  for(const [name,value] of Object.entries(apiExamples(lang))){
   const url=new URL(value),match=url.pathname.match(/^\/api\/v1\/barcode\/([a-z0-9]+)\.(png|svg)$/)!;
   assert.ok(match);assert.equal(url.origin,new URL(DEFAULT_BARCODE_API).origin);
   assert.ok(['1','2','3','4'].includes(url.searchParams.get('scale')!));
   assert.ok(['0','1'].includes(url.searchParams.get('label')!));
   if(name==='epc'){
    assert.equal(url.searchParams.has('text'),false);assert.equal(url.searchParams.get('iban'),paymentExamples[lang].iban);
    assert.equal(url.searchParams.get('name'),paymentExamples[lang].name);
    assert.equal(url.searchParams.get('message'),paymentExamples[lang].message);
   }
  }
  const examples=apiExamples(lang);
  assert.equal(new URL(examples.qrPng).search,new URL(examples.qrSvg).search);
 }
 assert.ok(apiExamples('de','https://images.example.test/custom/').qrPng.startsWith('https://images.example.test/custom/qrcode.png?'));
});

test('API reference translations share a complete structure and distinct localized navigation',()=>{
 const keys=Object.keys(apiDocs.en).sort();
 for(const lang of ['en','de','es','fr'] as const){
  assert.deepEqual(Object.keys(apiDocs[lang]).sort(),keys);
  for(const value of Object.values(apiDocs[lang]))assert.ok(value.trim());
 }
 for(const field of ['title','link','contents','parameters','examples','responses','limits'] as const){
  assert.equal(new Set(Object.values(apiDocs).map(copy=>copy[field])).size,4,field);
 }
});
