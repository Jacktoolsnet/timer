import {test} from 'node:test';
import assert from 'node:assert/strict';
import {barcodeFormats} from '../../backend/src/barcode-catalog.ts';
import {formatProfile,formatUse} from '../src/lib/format-information.ts';
import {discoveryText} from '../src/lib/discovery-text.ts';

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
test('specialized GS1, HIBC and composite variants do not inherit generic QR guidance',()=>{
 const find=(id:string)=>barcodeFormats.find(f=>f.id===id)!;
 assert.equal(formatProfile(find('qrcode')),'qr');assert.equal(formatProfile(find('gs1qrcode')),'gs1');
 assert.equal(formatProfile(find('gs1dlqrcode')),'digitalLink');assert.equal(formatProfile(find('hibcqrcode')),'hibc');
 assert.equal(formatProfile(find('ean13composite')),'composite');assert.equal(formatProfile('epc'),'epc');
 assert.notEqual(formatUse(find('qrcode'),'de'),formatUse(find('gs1qrcode'),'de'));
});
