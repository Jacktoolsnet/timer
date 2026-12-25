import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {AddressInfo} from 'node:net';
import express from 'express';
import bwipjs from 'bwip-js';
import type {DrawingContext} from 'bwip-js';
import {barcodeRouter} from '../src/barcode.js';
import {barcodeFormats,BarcodeInputError,captionDrawing,epcPayload,planBarcode,requestFromQuery,validIban} from '../src/barcode-core.js';
const payment={name:'Erika Muster',iban:'DE89370400440532013000',amount:'12,50',message:'Rechnung 42'};
const render=(type:string,text:string,label=false)=>{
 const plan=planBarcode({type,text,label});return bwipjs.render(plan.options,captionDrawing(bwipjs.drawingSVG(),plan,bwipjs));
};
test('all catalog examples produce bounded SVGs, with and without captions',()=>{
 assert.equal(barcodeFormats.length,108);assert.equal(new Set(barcodeFormats.map(f=>f.id)).size,barcodeFormats.length);
 for(const format of barcodeFormats)for(const label of [false,true]){
  let svg='';try{svg=render(format.id,format.example,label);}catch(error){assert.fail(format.id+': '+String(error));}
  assert.match(svg,/<svg /,format.id);assert.ok(!svg.includes('<script'),format.id);
  const dimensions=svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);assert.ok(dimensions,format.id);
  assert.ok(Number(dimensions[1])<=4096&&Number(dimensions[2])<=4096,format.id);
 }
});
test('EPC payload fields, decimal normalization, optional trailing lines and M/max13 policy',()=>{
 assert.equal(validIban(payment.iban),true);assert.equal(validIban('DE00370400440532013000'),false);
 assert.equal(epcPayload(payment).text,'BCD\n002\n1\nSCT\n\nErika Muster\nDE89370400440532013000\nEUR12.50\n\n\nRechnung 42');
 const minimal=epcPayload({name:'Test',iban:payment.iban});assert.ok(minimal.text.endsWith(payment.iban));
 const plan=planBarcode({type:'epc',payment,label:true});
 assert.equal(plan.options.eclevel,'M');assert.equal(plan.options.version,undefined);assert.ok(plan.caption.includes('EUR 12.50'));
 assert.match(bwipjs.render(plan.options,captionDrawing(bwipjs.drawingSVG(),plan,bwipjs)),/<svg/);
 assert.equal(epcPayload({name:'Test',iban:'FR1420041010050500013M02606',reference:'RF18539007547034'}).text.split('\n').at(-1),'RF18539007547034');
});
test('invalid EPC inputs never silently become another payment',()=>{
 for(const bad of [{name:''},{name:'A\nBCD'},{iban:'DE00370400440532013000'},{iban:'DE89\n370400440532013000'},{amount:'0'},{amount:'1.234'},{amount:'1e2'},{amount:'1000000000'},{bic:'INVALID'},{message:'x\nSCT'},{reference:'RF00539007547034'},{reference:'RF18539007547034',message:'also text'}]){
  assert.throws(()=>epcPayload({...payment,...bad}),BarcodeInputError);
 }
 assert.throws(()=>epcPayload({name:'Ä'.repeat(70),iban:payment.iban,message:'ä'.repeat(140)}),/payment_size/);
 assert.throws(()=>epcPayload({name:'Swiss recipient',iban:'CH9300762011623852957'}),/payment_bic/);
});
test('strict query schema, bounds, unsafe values and captions',()=>{
 assert.throws(()=>planBarcode({type:'unknown',text:'hello'}),/unknown_format/);
 for(const scale of [0,5,2.1,NaN])assert.throws(()=>planBarcode({type:'qrcode',text:'hello',scale}),/invalid_scale/);
 assert.throws(()=>planBarcode({type:'qrcode',text:'Ä'.repeat(1025)}),/invalid_text/);
 for(const query of ['text=a&text=b','text=a&scale=100','text=a&label=true','text=a&padding=0','text[a]=x'])assert.throws(()=>requestFromQuery('qrcode',new URLSearchParams(query)),BarcodeInputError);
 const hostile='<script>alert("test")</script>&';assert.ok(!render('qrcode',hostile,true).includes('<script>'));
 const plain=render('qrcode','https://jacktools.net',false),caption=render('qrcode','https://jacktools.net',true);
 assert.ok(caption.length>plain.length);assert.notEqual(caption.match(/viewBox="[^"]+"/)?.[0],plain.match(/viewBox="[^"]+"/)?.[0]);
 assert.throws(()=>render('code128','A'.repeat(1000)));
 const oversized=planBarcode({type:'qrcode',text:'safe'});assert.throws(()=>captionDrawing(bwipjs.drawingSVG(),oversized,bwipjs).init(5000,100),/image_size/);
});
async function withApi(run:(base:string)=>Promise<void>,limits={perMinute:60,totalPerMinute:240}){
 const app=express();app.use('/api/v1/barcode',barcodeRouter(limits));
 const server=app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server.once('listening',resolve));
 try{await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1/barcode`);}finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
}
test('public SVG/PNG image API, EPC, no-store, embedding headers and generic errors',async()=>withApi(async base=>{
 for(const extension of ['png','svg']){
  const response=await fetch(`${base}/qrcode.${extension}?text=hello&label=1`);
  assert.equal(response.status,200);assert.ok(response.headers.get('content-type')?.includes(extension==='png'?'image/png':'image/svg+xml'));
  assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(response.headers.get('cross-origin-resource-policy'),'cross-origin');assert.ok(!response.headers.has('set-cookie'));
  if(extension==='png')assert.deepEqual([...new Uint8Array(await response.arrayBuffer()).slice(0,8)],[137,80,78,71,13,10,26,10]);else assert.match(await response.text(),/<svg/);
 }
 const query=new URLSearchParams(payment);
 assert.equal((await fetch(`${base}/epc.png?${query}`)).status,200);
 for(const path of ['/qrcode.svg?text=','/qrcode.bmp?text=x','/raw.svg?text=123','/qrcode.svg?text=a&scale=999','/ean13.png?text=private-secret','/qrcode.svg?text=a&text=b']){
  const response=await fetch(base+path);assert.equal(response.status,400,path);assert.ok(!(await response.text()).includes('private-secret'));
 }
 assert.equal((await fetch(`${base}/qrcode.svg?text=${'a'.repeat(12000)}`)).status,414);
 const head=await fetch(`${base}/qrcode.png?text=hello`,{method:'HEAD'});assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
}));
test('bounded API rate limiter rejects excess requests',async()=>withApi(async base=>{
 assert.equal((await fetch(base+'/qrcode.svg?text=hello')).status,200);
 const response=await fetch(base+'/qrcode.svg?text=hello');assert.equal(response.status,429);assert.equal(response.headers.get('retry-after'),'60');
},{perMinute:1,totalPerMinute:10}));

test('application image route bypasses admin CORS/auth but retains image security headers',async()=>{
 const {createApp}=await import('../src/app.js');const {loadConfig}=await import('../src/config.js');
 const config=loadConfig({ROOT_USERNAME:'root',ROOT_PASSWORD:'barcode-test-password!',SESSION_SECRET:'barcode-test-session-secret-over-32-characters',TV_ENABLED:'false'});
 let calls=0;const db={query:async()=>{calls++;throw new Error('must not access database');}} as unknown as import('../src/database.js').Database;
 const app=await createApp(config,db),server=app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server.once('listening',resolve));
 try{
  const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const response=await fetch(base+'/api/v1/barcode/qrcode.svg?text=a?b',{headers:{Origin:'https://example.org'}});
  assert.equal(response.status,200);assert.equal(calls,0);assert.equal(response.headers.get('cross-origin-resource-policy'),'cross-origin');assert.equal(response.headers.get('cache-control'),'no-store');
  assert.ok(!response.headers.has('access-control-allow-credentials'));assert.ok(!response.headers.has('set-cookie'));
  assert.equal((await fetch(base+'/api/v1/admin/users',{headers:{Origin:'https://example.org'}})).status,403);
 }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));}
});

test('captions register the embedded font once and retain umlauts and composed accents without changing payloads',async()=>{
 let loads=0;const renderer={loadFont(name:string,data:string){loads++;bwipjs.loadFont(name,data);}};
 const text='ÄÖÜ äöü ß Überweisung José François Muñoz'.normalize('NFD');
 const plan=planBarcode({type:'qrcode',text,label:true});
 const drawing=bwipjs.drawingSVG(),captions:string[]=[];const drawText=drawing.text.bind(drawing);
 drawing.text=(x,y,text,rgb,font)=>{captions.push(text);drawText(x,y,text,rgb,font);};
 const svg=bwipjs.render(plan.options,captionDrawing(drawing,plan,renderer));
 assert.equal(loads,1);assert.equal(plan.text,text);assert.equal(plan.options.text,text);
 assert.deepEqual(captions,[text.normalize('NFC')]);assert.ok(svg.includes('<path'));
 for(const character of 'ÄÖÜäöüßéèêëáíóúñç'){
  assert.ok(drawing.measure(character,'Inconsolata',15,15).width>0,`${character}: glyph must not disappear`);
 }
 const png=await bwipjs.render(plan.options,captionDrawing(bwipjs.drawingZlibPng(),plan,renderer));
 assert.ok(png.length>0);assert.equal(loads,1);
 const plain=planBarcode({type:'qrcode',text:'No caption'});
 captionDrawing(bwipjs.drawingSVG(),plain,{loadFont(){assert.fail('Plain codes must not load a caption font');}});
});

test('multiline captions keep visible spacing at every scale in SVG and PNG, including accents and descenders',async()=>{
 for(const scale of [1,2,3,4])for(const type of ['qrcode','epc'])for(const format of ['svg','png']){
  const line='ÄÖÜ gjpqy Überweisung';
  const plan=planBarcode({type,scale,label:true,text:[line,'',line.repeat(4),line].join('\n'),payment:{...payment,name:line,message:line.repeat(4)}});
  const drawing:DrawingContext<string|Promise<Buffer>>=format==='svg'?bwipjs.drawingSVG():bwipjs.drawingZlibPng();
  const captions:Array<{y:number;ascent:number;descent:number}>=[];
  const drawText=drawing.text.bind(drawing);
  drawing.text=(x,y,text,rgb,font)=>{
   captions.push({y,...drawing.measure(text,font.name,font.width,font.height)});
   drawText(x,y,text,rgb,font);
  };
  // Both drawing backends receive the same caption layout, including wrapped/empty lines.
  const image=await bwipjs.render(plan.options,captionDrawing(drawing,plan,bwipjs));
  assert.ok(image.length>0);assert.ok(captions.length>=4);
  for(let i=1;i<captions.length;i++){
   const previous=captions[i-1],current=captions[i];
   assert.ok(current.y-current.ascent-(previous.y+previous.descent)>=Math.max(3,scale),`${type}/${format}, scale ${scale}: line ${i} overlaps or has insufficient spacing`);
  }
  assert.equal(plan.options.text,plan.text);
 }
});

test('wide captions center every primitive once without shifting the caption or scaling modules',()=>{
 const calls:unknown[][]=[];
 const drawing:DrawingContext<string>={
  scale:(x,y)=>[x,y],measure:()=>({width:200,ascent:10,descent:2}),
  init:(...args)=>{calls.push(['init',...args]);},line:(...args)=>{calls.push(['line',...args]);},
  polygon:(points)=>{calls.push(['polygon',points]);},hexagon(points){this.polygon(points);},
  ellipse:(...args)=>{calls.push(['ellipse',...args]);},fill:(rgb)=>{calls.push(['fill',rgb]);},
  text:(...args)=>{calls.push(['text',...args]);},end:()=>'image'
 };
 const plan=planBarcode({type:'qrcode',text:'Wide caption',label:true});
 const centered=captionDrawing(drawing,plan,{loadFont(){}});
 centered.init(100,80);centered.line(1,2,3,4,5,'000000');
 const points:Array<[number,number]>=[[0,0],[10,0],[10,10],[0,10]];
 centered.polygon(points);centered.hexagon([[0,0],[1,1],[2,2],[3,3],[4,4]]);
 centered.ellipse(1,2,3,4,true);centered.text(1,2,'Symbol text','000000',{name:'test',width:10,height:10,dx:0});
 assert.equal(centered.end(),'image');
 assert.deepEqual(calls[0],['init',200,137]);assert.deepEqual(calls[1],['line',51,2,53,4,5,'000000']);
 assert.deepEqual(calls[2],['polygon',[[50,0],[60,0],[60,10],[50,10]]]);
 assert.deepEqual(calls[3],['polygon',[[50,0],[51,1],[52,2],[53,3],[54,4]]]);
 assert.deepEqual(calls[4],['ellipse',51,2,3,4,true]);assert.equal(calls[5][1],51);
 assert.equal(calls[6][1],0); // Caption is centered in the full width, not shifted again.
 assert.deepEqual(points,[[0,0],[10,0],[10,10],[0,10]]);
 calls.length=0;drawing.measure=()=>({width:50,ascent:10,descent:2});
 const narrow=captionDrawing(drawing,plan,{loadFont(){}});narrow.init(100,80);narrow.line(1,2,3,4,5,'000000');
 assert.deepEqual(calls[0],['init',100,137]);assert.deepEqual(calls[1],['line',1,2,3,4,5,'000000']);
 calls.length=0;const plain=captionDrawing(drawing,planBarcode({type:'qrcode',text:'No caption'}),{loadFont(){}});
 plain.init(100,80);plain.line(1,2,3,4,5,'000000');
 assert.deepEqual(calls[0],['init',100,80]);assert.deepEqual(calls[1],['line',1,2,3,4,5,'000000']);
});
