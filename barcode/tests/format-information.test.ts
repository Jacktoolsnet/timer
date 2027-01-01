import {test} from 'node:test';
import assert from 'node:assert/strict';
import {barcodeFormats} from '../../backend/src/barcode-catalog.ts';
import {formatProfile,formatUse} from '../src/lib/format-information.ts';
import {discoveryText} from '../src/lib/discovery-text.ts';
import {formatDescription} from '../src/lib/format-descriptions.ts';
import {barcodeSeo} from '../src/lib/barcode-seo.ts';
import {barcodeText} from '../src/lib/barcode-text.ts';

test('every supported format has localized use guidance without falling back to English',()=>{
 for(const format of [...barcodeFormats,'epc' as const]){
  const descriptions=(['en','de','es','fr'] as const).map(lang=>formatUse(format,lang));
  assert.equal(new Set(descriptions).size,4);
  for(const description of descriptions)assert.ok(description.length>60);
 }
 for(const lang of ['en','de','es','fr'] as const){
  assert.ok(discoveryText[lang].description.length>100);
  assert.ok(discoveryText[lang].generatorTitle.includes('{name}'));
 }
});

test('all 109 formats have distinct editorial descriptions in four languages, without generic fallbacks',()=>{
 const formats=[...barcodeFormats,{id:'epc',name:'GiroCode'}];
 for(const lang of ['en','de','es','fr'] as const){
  const contents=formats.map(format=>formatDescription(format.id,lang));
  assert.equal(new Set(contents.map(content=>content.paragraphs.join('\n\n'))).size,109);
  for(const content of contents){
   assert.ok(content.paragraphs.length>=1);
   assert.ok(content.paragraphs.join(' ').length>150);
   assert.equal(new URL(content.reference).protocol,'https:');assert.ok(content.referenceLabel);
  }
  const metadata=formats.map(format=>barcodeSeo(format.id,format.id==='epc'?barcodeText[lang].epc:format.name,lang));
  assert.equal(new Set(metadata.map(meta=>meta.title)).size,109);
  assert.equal(new Set(metadata.map(meta=>meta.description)).size,109);
  for(const meta of metadata){assert.ok(meta.description.length>=75);assert.ok(meta.description.length<=240);}
 }
 for(const format of formats)assert.equal(new Set((['en','de','es','fr'] as const).map(lang=>formatDescription(format.id,lang).paragraphs.join(' '))).size,4);
 assert.throws(()=>formatDescription('missing-format','de'),/Missing format description/);
});

test('specialist editorial texts distinguish carriers, input structures and non-barcode marks',()=>{
 const text=(id:string)=>formatDescription(id,'de').paragraphs.join(' ');
 assert.match(text('gs1dlqrcode'),/Webadresse/);assert.match(text('gs1qrcode'),/Elementzeichenfolgen/);
 assert.match(text('hibcqrcode'),/HIBC/);assert.match(text('hibcqrcode'),/Gesundheitsbereich/);
 assert.match(text('ean13composite'),/Composite/);assert.match(text('ean13composite'),/13-stellige/);
 assert.match(text('flattermarken'),/Buchherstellung/);assert.match(text('daft'),/Testmuster/);
 assert.match(text('matrix2of5'),/linearer Strichcode/);
 assert.equal(barcodeFormats.find(format=>format.id==='matrix2of5')!.category,'linear');
});
test('specialized GS1, HIBC and composite variants do not inherit generic QR guidance',()=>{
 const find=(id:string)=>barcodeFormats.find(f=>f.id===id)!;
 assert.equal(formatProfile(find('qrcode')),'qr');assert.equal(formatProfile(find('gs1qrcode')),'gs1');
 assert.equal(formatProfile(find('gs1dlqrcode')),'digitalLink');assert.equal(formatProfile(find('hibcqrcode')),'hibc');
 assert.equal(formatProfile(find('ean13composite')),'composite');assert.equal(formatProfile('epc'),'epc');
 assert.notEqual(formatUse(find('qrcode'),'de'),formatUse(find('gs1qrcode'),'de'));
});

test('function-first metadata promises image generation, preserves format explanations and does not issue identifiers',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  for(const format of [...barcodeFormats,{id:'epc',name:barcodeText[lang].epc}]){
   const meta=barcodeSeo(format.id,format.name,lang);
   assert.ok(meta.lead.includes('PNG')&&meta.lead.includes('SVG'));
   assert.ok(meta.description.startsWith(meta.lead));
   assert.deepEqual(meta.content,formatDescription(format.id,lang));
  }
  assert.match(barcodeSeo('ean13','EAN-13',lang).description,/GTIN/);
  assert.ok(!barcodeSeo('ean13','EAN-13',lang).description.includes('13-stellige Produktkennung als Strichcode dar'));
 }
});
