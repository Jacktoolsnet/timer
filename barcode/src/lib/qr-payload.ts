/** Structured QR contents. No network, persistence or interpretation of scanned data. */
export const qrAssistantIds=['wifi','vcard','email','phone'] as const;
export type QrAssistant=typeof qrAssistantIds[number];
export type QrValues=Record<string,string>;
export class QrInputError extends Error {
 readonly code:'ssid'|'password'|'name'|'email'|'phone'|'url'|'text';
 constructor(code:QrInputError['code']){super(code);this.code=code;}
}
const fail=(code:QrInputError['code']):never=>{throw new QrInputError(code);};
const bytes=(text:string)=>new TextEncoder().encode(text).length;
const controls=/[\u0000-\u001f\u007f]/u;
const wifiEscape=(value:string)=>value.replace(/[\\;,:\"]/g,'\\$&');
// Quote hex-looking strings so scanners do not interpret a literal SSID/key as hex bytes.
const wifiValue=(value:string)=>/^[\da-f]+$/i.test(value)?`"${wifiEscape(value)}"`:wifiEscape(value);
const cardEscape=(value:string)=>value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/[;,]/g,'\\$&');
function foldLine(line:string):string {
 let result='',column=0;
 for(const character of line){
  const size=bytes(character);
  if(column+size>75){result+='\r\n ';column=1;}
  result+=character;column+=size;
 }
 return result;
}
function email(value:string):string {
 const address=value.trim();
 // Deliberately one ordinary mailbox, not recipient lists or arbitrary mail headers.
 if(address.length>254||!/^[a-z\d.!#$'*+\-/=?^_`{|}~]+@[a-z\d](?:[a-z\d.-]*[a-z\d])?\.[a-z]{2,}$/i.test(address))fail('email');
 return address;
}
function phone(value:string):string {
 if(!/^\+[\d ().-]+$/.test(value.trim()))fail('phone');
 const number=value.trim().replace(/[ ().-]/g,'');
 if(!/^\+[1-9]\d{2,14}$/.test(number))fail('phone');
 return number;
}
export function buildQrPayload(kind:QrAssistant,values:QrValues):string {
 const value=(key:string)=>values[key]||'';
 let payload:string;
 if(kind==='wifi'){
  const ssid=value('ssid'),password=value('password'),security=value('security');
  if(!ssid||bytes(ssid)>32||controls.test(ssid))fail('ssid');
  if(!['WPA','nopass'].includes(security))fail('password');
  if(security!=='nopass'&&(!password||bytes(password)>128||controls.test(password)))fail('password');
  payload=`WIFI:T:${security};S:${wifiValue(ssid)};${security==='nopass'?'':`P:${wifiValue(password)};`}${value('hidden')?'H:true;':''};`;
 }else if(kind==='email'){
  const address=email(value('email'));
  if(controls.test(value('subject')))fail('email');
  const fields:Array<[string,string]>=[];
  if(value('subject'))fields.push(['subject',value('subject')]);
  if(value('body'))fields.push(['body',value('body').replace(/\r\n|\r|\n/g,'\r\n')]);
  payload=`mailto:${encodeURIComponent(address).replace('%40','@')}${fields.length?'?'+fields.map(([key,text])=>`${key}=${encodeURIComponent(text)}`).join('&'):''}`;
 }else if(kind==='phone'){
  payload=`tel:${phone(value('phone'))}`;
 }else{
  const first=value('firstName').trim(),last=value('lastName').trim();
  if(!first&&!last)fail('name');
  const lines=['BEGIN:VCARD','VERSION:3.0',`N:${cardEscape(last)};${cardEscape(first)};;;`,`FN:${cardEscape([first,last].filter(Boolean).join(' '))}`];
  if(value('organization').trim())lines.push(`ORG:${cardEscape(value('organization').trim())}`);
  if(value('phone').trim())lines.push(`TEL;TYPE=CELL:${phone(value('phone'))}`);
  if(value('email').trim())lines.push(`EMAIL;TYPE=INTERNET:${email(value('email'))}`);
  if(value('website').trim()){
   let url:URL;try{url=new URL(value('website').trim());}catch{throw new QrInputError('url');}
   if(!['https:','http:'].includes(url.protocol)||url.username||url.password||controls.test(value('website')))fail('url');
   lines.push(`URL:${url.href}`);
  }
  lines.push('END:VCARD');payload=lines.map(foldLine).join('\r\n')+'\r\n';
 }
 if(bytes(payload)>2048)fail('text');
 return payload;
}
export const qrExamples:Record<QrAssistant,QrValues>={
 wifi:{ssid:'JackTools Gäste',security:'WPA',password:'Demo;Passwort:42',hidden:''},
 vcard:{firstName:'Erika',lastName:'Mustermann',organization:'Beispiel & Partner',phone:'+49 30 1234567',email:'erika@example.com',website:'https://example.com'},
 email:{email:'hallo@example.com',subject:'Grüße & eine Frage',body:'Hallo,\nbitte sende mir weitere Informationen.\nVielen Dank!'},
 phone:{phone:'+49 30 1234567'}
};
