import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAX_SCAN_RESULTS,displayScanFormat,scanResultsText} from '../src/lib/scan-results.ts';
test('scan exports preserve Unicode, multiline values and equal contents at different locations',()=>{
 const results=[{text:'Grüße\nZeile 2',format:'QR CODE',x:10,y:10},{text:'Grüße\nZeile 2',format:'QR CODE',x:400,y:10}];
 assert.equal(MAX_SCAN_RESULTS,32);assert.equal(scanResultsText(results.slice(0,1)),results[0].text);
 assert.equal(scanResultsText(results),'1. QR CODE\nGrüße\nZeile 2\n\n2. QR CODE\nGrüße\nZeile 2');
 assert.equal(displayScanFormat('QRCode'),'QR CODE');assert.equal(displayScanFormat('Code128'),'CODE 128');assert.equal(displayScanFormat('EAN13'),'EAN 13');assert.equal(displayScanFormat('DataMatrix'),'DATA MATRIX');
});
