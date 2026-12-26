import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildQrPayload,qrExamples,qrAssistantIds,QrInputError} from '../src/lib/qr-payload.ts';
import {qrToolsText} from '../src/lib/qr-tools-text.ts';
const invalid=(kind:Parameters<typeof buildQrPayload>[0],values:Record<string,string>,code:string)=>assert.throws(()=>buildQrPayload(kind,values),error=>error instanceof QrInputError&&error.code===code);
test('Wi-Fi QR escapes delimiters and preserves significant spaces and Unicode',()=>{
 assert.equal(buildQrPayload('wifi',{ssid:' Café;:"\\, ',security:'WPA',password:' pass;:"\\, ',hidden:'on'}),'WIFI:T:WPA;S: Café\\;\\:\\"\\\\\\, ;P: pass\\;\\:\\"\\\\\\, ;H:true;;');
 assert.equal(buildQrPayload('wifi',{ssid:'ABCD',security:'nopass',password:'ignored'}),'WIFI:T:nopass;S:"ABCD";;');
 invalid('wifi',{ssid:'é'.repeat(17),security:'nopass'},'ssid');
 invalid('wifi',{ssid:'demo\nS:evil',security:'nopass'},'ssid');
 invalid('wifi',{ssid:'demo',security:'WPA',password:''},'password');
 invalid('wifi',{ssid:'demo',security:'WPA2-EAP',password:'demo'},'password');
});
test('vCard includes required fields, escapes injection and folds UTF-8 lines without splitting characters',()=>{
 const card=buildQrPayload('vcard',{firstName:'Erika; Ärztin',lastName:'Muster,mann',organization:'Ä'.repeat(100)+'\r\nTEL:evil',phone:'+49 (30) 123-4567',email:'erika+test@example.com',website:'https://example.com/a?x=1&y=2'});
 assert.ok(card.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\nN:Muster\\,mann;Erika\\; Ärztin;;;\r\n'));
 assert.ok(card.includes('TEL;TYPE=CELL:+49301234567\r\n'));assert.ok(card.endsWith('END:VCARD\r\n'));
 const unfolded=card.replace(/\r\n /g,'');assert.ok(unfolded.includes('ORG:'+'Ä'.repeat(100)+'\\nTEL:evil\r\n'));
 assert.ok(!card.includes('\r\nTEL:evil'));
 for(const line of card.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75);
 invalid('vcard',{firstName:' '},'name');
 invalid('vcard',{firstName:'Test',website:'javascript:alert(1)'},'url');
 invalid('vcard',{firstName:'Test',website:'https://user:secret@example.com'},'url');
 invalid('vcard',{firstName:'Test',website:'https://example.com\r\nFN:fake'},'url');
 invalid('vcard',{firstName:'Test',organization:'Ä'.repeat(2000)},'text');
});
test('mailto safely encodes recipients, subject, Unicode, delimiters and CRLF body',()=>{
 const payload=buildQrPayload('email',{email:'test+tag@example.com',subject:'Grüße & hello? + #',body:'Erste Zeile\nZweite & bcc=evil@example.com'});
 assert.ok(payload.startsWith('mailto:test%2Btag@example.com?subject=Gr%C3%BC%C3%9Fe%20%26%20hello%3F%20%2B%20%23&body='));
 assert.equal(new URL(payload).searchParams.get('body'),'Erste Zeile\r\nZweite & bcc=evil@example.com');
 assert.equal(new URL(payload).searchParams.has('bcc'),false);
 invalid('email',{email:'a@example.com,b@example.com'},'email');
 invalid('email',{email:'a@example.com?bcc=evil@example.com'},'email');
 invalid('email',{email:'a@example.com',subject:'hello\r\nBcc:evil@example.com'},'email');
});
test('tel uses only a global number without unintended URI parameters',()=>{
 assert.equal(buildQrPayload('phone',{phone:'+49 (30) 123-4567'}),'tel:+49301234567');
 for(const phone of ['030 1234567','+49;ext=123','+49?evil','+0123456','+1234567890123456'])invalid('phone',{phone},'phone');
});
test('every assistant has valid examples and complete localized text',()=>{
 for(const id of qrAssistantIds){assert.ok(buildQrPayload(id,qrExamples[id]));
  const descriptions=new Set();for(const lang of ['en','de','es','fr'] as const){const copy=qrToolsText[lang].pages[id];assert.ok(copy.title&&copy.description&&copy.guide.length>150&&copy.note);descriptions.add(copy.description);}assert.equal(descriptions.size,4);
 }
});
