/** Shared, browser-safe validation/rendering policy. No network or persistence. */
import type {DrawingContext,RenderOptions} from 'bwip-js/generic';
import {barcodeFormats} from './barcode-catalog.js';
import {CAPTION_FONT_NAME,CAPTION_FONT_DATA} from './barcode-caption-font.js';
export {barcodeFormats} from './barcode-catalog.js';

export class BarcodeInputError extends Error {
 constructor(public readonly code:string){super(code);}
}
const fail=(code:string):never=>{throw new BarcodeInputError(code);};
export const MAX_TEXT_BYTES=2048;
export interface Payment {name:string;iban:string;bic?:string;amount?:string;message?:string;reference?:string}
export interface BarcodeRequest {type:string;text?:string;label?:boolean;scale?:number;payment?:Payment}
export type BarcodeOptions=RenderOptions & {eclevel?:string;version?:number};
export interface BarcodePlan {options:BarcodeOptions;caption:string;text:string;type:string;scale:number}

/** ISO 13616 syntax, country length and MOD-97. This cannot verify account ownership. */
const ibanLengths:Record<string,number>={AD:24,AE:23,AL:28,AT:20,AZ:28,BA:20,BE:16,BG:22,BH:22,BR:29,BY:28,CH:21,CR:22,CY:28,CZ:24,DE:22,DK:18,DO:28,EE:20,EG:29,ES:24,FI:18,FO:18,FR:27,GB:22,GE:22,GI:23,GL:18,GR:27,GT:28,HR:21,HU:28,IE:22,IL:23,IQ:23,IS:26,IT:27,JO:30,KW:30,KZ:20,LB:28,LC:32,LI:21,LT:20,LU:20,LV:21,MC:27,MD:24,ME:22,MK:19,MR:27,MT:31,MU:30,NL:18,NO:15,PK:24,PL:28,PS:29,PT:25,QA:29,RO:24,RS:22,SA:24,SC:31,SE:24,SI:19,SK:24,SM:27,ST:25,SV:28,TL:23,TN:24,TR:26,UA:29,VA:22,VG:24,XK:20};
export function validIban(value:string):boolean {
 if(!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(value)||ibanLengths[value.slice(0,2)]!==value.length)return false;
 return mod97(value.slice(4)+value.slice(0,4))===1;
}
function mod97(value:string):number {
 let remainder=0;
 for(const char of value){const digits=/[A-Z]/.test(char)?String(char.charCodeAt(0)-55):char;for(const digit of digits)remainder=(remainder*10+Number(digit))%97;}
 return remainder;
}
const clean=(value:string|undefined,max:number,code:string):string=>{
 const text=(value||'').trim();
 if([...text].length>max||/[\u0000-\u001f\u007f]/u.test(text))fail(code);
 return text;
};
const eea=new Set('AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK'.split(' '));
export function epcPayload(payment:Payment):{text:string;caption:string} {
 const name=clean(payment.name,70,'payment_name');if(!name)fail('payment_name');
 const iban=(payment.iban||'').replace(/ /g,'').toUpperCase();if(!validIban(iban))fail('payment_iban');
 const bic=clean(payment.bic,11,'payment_bic').toUpperCase();
 if((bic&&!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic))||(!bic&&!eea.has(iban.slice(0,2))))fail('payment_bic');
 const amount=clean(payment.amount,12,'payment_amount').replace(',','.');
 if(amount&&(!/^\d{1,9}(\.\d{1,2})?$/.test(amount)||Number(amount)<0.01||Number(amount)>999999999.99))fail('payment_amount');
 const money=amount?Number(amount).toFixed(2):'';
 const message=clean(payment.message,140,'payment_message');
 const reference=clean(payment.reference,35,'payment_reference').replace(/ /g,'').toUpperCase();
 if(reference&&(!/^RF\d{2}[A-Z0-9]{1,21}$/.test(reference)||mod97(reference.slice(4)+reference.slice(0,4))!==1))fail('payment_reference');
 if(reference&&message)fail('payment_reference');
 const lines=['BCD','002','1','SCT',bic,name,iban,money?'EUR'+money:'','',''+reference,message];
 while(lines.at(-1)==='')lines.pop();
 const text=lines.join('\n');if(new TextEncoder().encode(text).length>331)fail('payment_size');
 return {text,caption:[name,iban,bic,money?'EUR '+money:'',reference||message].filter(Boolean).join('\n')};
}
export function planBarcode(input:BarcodeRequest):BarcodePlan {
 const format=barcodeFormats.find(f=>f.id===input.type);
 if(!format&&input.type!=='epc')fail('unknown_format');
 const scale=input.scale??3;if(!Number.isInteger(scale)||scale<1||scale>4)fail('invalid_scale');
 let text=input.text||'',caption=text;
 if(input.type==='epc')({text,caption}=epcPayload(input.payment||{name:'',iban:''}));
 if(!text||new TextEncoder().encode(text).length>MAX_TEXT_BYTES)fail('invalid_text');
 // Do not accept any encoder options from untrusted input. Defaults are reviewed catalog data.
 const options:BarcodeOptions={...format?.defaults,bcid:input.type==='epc'?'qrcode':input.type,text,scale,padding:12,backgroundcolor:'FFFFFF',barcolor:'000000',includetext:false,sizelimit:4_000_000};
 // Choose the smallest symbol. Enforce EPC's maximum version 13 at drawing init.
 if(input.type==='epc')Object.assign(options,{eclevel:'M'});
 return {options,caption:input.label?caption:'',text,type:input.type,scale};
}

/** Draw the caption as embedded glyph paths: identical SVG/PNG, no markup or remote fonts.
 * It sits outside the symbol's padding/quiet zone. Size checks also protect SVG rendering. */
interface CaptionFontRenderer {loadFont(name:string,data:string):void}
const captionFontRenderers=new WeakSet<CaptionFontRenderer>();
export function captionDrawing<T>(drawing:DrawingContext<T>,plan:BarcodePlan,renderer:CaptionFontRenderer):DrawingContext<T> {
 // Register against the actual renderer instance: browser and Node builds have separate font registries.
 if(plan.caption&&!captionFontRenderers.has(renderer)){
  renderer.loadFont(CAPTION_FONT_NAME,CAPTION_FONT_DATA);captionFontRenderers.add(renderer);
 }
 const font={name:CAPTION_FONT_NAME,width:5*plan.scale,height:5*plan.scale,dx:0};
 const gap=12*plan.scale;
 let lineHeight=7*plan.scale;
 const lines=plan.caption?plan.caption.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').split('\n').flatMap(line=>{
  const chars=Array.from(line);return Array.from({length:Math.max(1,Math.ceil(chars.length/48))},(_,i)=>chars.slice(i*48,(i+1)*48).join(''));
 }):[];
 let width=0,height=0,offset=0;
 const shift=<P extends Array<[number,number]>>(points:P):P=>points.map(([x,y])=>[x+offset,y]) as P;
 // Separate adapter: a renderer's hexagon() may call its polygon(), which must not shift twice.
 return {
  ...drawing,
  setopts:drawing.setopts?.bind(drawing),scale:drawing.scale.bind(drawing),measure:drawing.measure.bind(drawing),
  init(w,h){
   // bwip-js' default QR module is two drawing units, before integer scaling.
   if(plan.type==='epc'&&(w>69*2*plan.scale||h>69*2*plan.scale))fail('payment_size');
   const metrics=lines.map(line=>drawing.measure(line,font.name,font.width,font.height));
   // Small glyphs are pixel-hinted to a minimum size, so 7 * scale can be shorter
   // than the actual text at scale 1. Include accents, descenders and a visible gap.
   lineHeight=Math.max(7*plan.scale,Math.max(0,...metrics.map(m=>m.ascent))+Math.max(0,...metrics.map(m=>m.descent))+Math.max(3,plan.scale));
   width=Math.max(w,...metrics.map(m=>m.width));height=h;
   // Translate by whole pixels only: preserve module sizes and quiet zones in SVG and PNG.
   offset=Math.floor((width-w)/2);
   const totalHeight=h+(lines.length?gap+lines.length*lineHeight:0),padding=24*plan.scale;
   if(width+padding>4096||totalHeight+padding>4096||(width+padding)*(totalHeight+padding)>4_000_000)fail('image_size');
   drawing.init(width,totalHeight);
  },
  line:(x0,y0,x1,y1,lw,rgb)=>drawing.line(x0+offset,y0,x1+offset,y1,lw,rgb),
  polygon:points=>drawing.polygon(shift(points)),
  hexagon:points=>drawing.hexagon(shift(points)),
  ellipse:(x,y,rx,ry,ccw)=>drawing.ellipse(x+offset,y,rx,ry,ccw),
  fill:drawing.fill.bind(drawing),
  text:(x,y,text,rgb,font)=>drawing.text(x+offset,y,text,rgb,font),
  end(){
   lines.forEach((line,index)=>drawing.text(Math.max(0,(width-drawing.measure(line,font.name,font.width,font.height).width)/2),height+gap+(index+1)*lineHeight,line,'000000',font));
   return drawing.end();
  }
 };
}

/** Strict query schema shared with the UI URL builder. Duplicate/nested/unknown keys rejected. */
export function requestFromQuery(type:string,query:URLSearchParams):BarcodeRequest {
 const allowed=type==='epc'?['name','iban','bic','amount','message','reference','label','scale']:['text','label','scale'];
 for(const key of query.keys())if(!allowed.includes(key)||query.getAll(key).length!==1)fail('invalid_parameters');
 const label=query.get('label');if(label!==null&&!['0','1'].includes(label))fail('invalid_parameters');
 const scale=query.get('scale');if(scale!==null&&!/^[1-4]$/.test(scale))fail('invalid_scale');
 return {type,label:label==='1',scale:scale===null?3:Number(scale),text:query.get('text')||'',payment:type==='epc'?{name:query.get('name')||'',iban:query.get('iban')||'',bic:query.get('bic')||'',amount:query.get('amount')||'',message:query.get('message')||'',reference:query.get('reference')||''}:undefined};
}
