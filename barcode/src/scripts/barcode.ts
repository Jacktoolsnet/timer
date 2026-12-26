import {buildQrPayload,qrExamples,QrInputError,type QrAssistant} from '../lib/qr-payload';
import {qrToolsText} from '../lib/qr-tools-text';
import bwipjs from 'bwip-js/browser';
import {enhanceScaleSlider} from './scale-slider';
import {hideErrorToast,showErrorToast} from './error-toast';
import {BarcodeInputError,captionDrawing,planBarcode,type BarcodeRequest,type BarcodePlan} from '../../../backend/src/barcode-core';
import {barcodeText} from '../lib/barcode-text';
import {paymentExamples} from '../lib/barcode-examples';
import type {Language} from '../lib/i18n';
const root=document.querySelector<HTMLElement>('#generator')!;
const t=barcodeText[root.dataset.lang as Language];
const assistant=root.dataset.assistant as QrAssistant|undefined;
function syncQrFields(){
 if(assistant!=='wifi')return;
 const open=(form.elements.namedItem('security') as RadioNodeList).value==='nopass';
 const password=form.elements.namedItem('password') as HTMLInputElement;
 password.disabled=open;password.required=!open;document.getElementById('qr-password-field')!.hidden=open;
}
const form=document.querySelector<HTMLFormElement>('#barcode-form')!;
const image=document.querySelector<HTMLImageElement>('#barcode-image')!;
const placeholder=document.querySelector<HTMLElement>('#preview-placeholder')!;
const status=document.querySelector<HTMLElement>('#barcode-status')!;
const png=document.querySelector<HTMLButtonElement>('#download-png')!,svg=document.querySelector<HTMLButtonElement>('#download-svg')!;
const urls=document.querySelector<HTMLElement>('#image-urls')!;
const copyStatus=document.querySelector<HTMLElement>('#copy-status')!;
const copyButtons=urls.querySelectorAll<HTMLButtonElement>('[data-copy-url]');
let copyAttempt=0;
let source='',previewUrl='',plan:BarcodePlan|undefined,timer:ReturnType<typeof setTimeout>|undefined,revision=0;
function input():BarcodeRequest {
 const data=new FormData(form),value=(key:string)=>String(data.get(key)||'');
 return {type:root.dataset.type!,text:assistant?buildQrPayload(assistant,Object.fromEntries([...data].map(([key,value])=>[key,String(value)]))):value('text'),scale:Number(value('scale')),label:data.has('label'),payment:root.dataset.type==='epc'?{name:value('name'),iban:value('iban'),bic:value('bic'),amount:value('amount'),message:value('message'),reference:value('reference')}:undefined};
}
function showError(error:unknown){
 showErrorToast(error instanceof QrInputError?qrToolsText[root.dataset.lang as Language].errors[error.code]:error instanceof BarcodeInputError?t.errors[error.code as keyof typeof t.errors]||t.invalid:t.invalid);
}
function invalidate(){
 revision++;source='';plan=undefined;png.disabled=svg.disabled=true;image.hidden=true;image.removeAttribute('src');placeholder.hidden=false;urls.hidden=true;
 for(const field of urls.querySelectorAll<HTMLInputElement>('input'))field.value='';
 copyAttempt++;copyStatus.textContent='';
 for(const button of copyButtons)delete button.dataset.copied;
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl='';}
 status.textContent='';hideErrorToast();
}
function generate():boolean {
 clearTimeout(timer);invalidate();
 try{
  plan=planBarcode(input());
  source=bwipjs.render(plan.options,captionDrawing(bwipjs.drawingSVG(),plan,bwipjs));
  previewUrl=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
  image.src=previewUrl;image.hidden=false;placeholder.hidden=true;png.disabled=svg.disabled=false;
  return true;
 }catch(error){plan=undefined;source='';showError(error);return false;}
}
form.addEventListener('submit',event=>{event.preventDefault();generate();});
form.addEventListener('input',()=>{syncQrFields();clearTimeout(timer);invalidate();timer=setTimeout(()=>{if(form.checkValidity())generate();},350);});
document.querySelector<HTMLButtonElement>('#use-example')?.addEventListener('click',event=>{
 if(assistant){
  for(const [name,value] of Object.entries(qrExamples[assistant])){
   const field=form.elements.namedItem(name);
   if(field instanceof HTMLInputElement&&field.type==='checkbox')field.checked=!!value;
   else if(field) (field as HTMLInputElement|RadioNodeList).value=value;
  }
  syncQrFields();
 }else if(root.dataset.type==='epc'){
  for(const [name,value] of Object.entries(paymentExamples[root.dataset.lang as Language])){
   (form.elements.namedItem(name) as HTMLInputElement).value=value;
  }
 }else{
  form.querySelector<HTMLTextAreaElement>('[name=text]')!.value=(event.currentTarget as HTMLElement).dataset.example!;
 }
 generate();
});
function download(blob:Blob,extension:string){
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`jacktools-${assistant||root.dataset.type}.${extension}`;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
svg.addEventListener('click',()=>{if(source)download(new Blob([source],{type:'image/svg+xml'}),'svg');});
png.addEventListener('click',async()=>{
 if(!source)return;
 const current=revision,snapshot=source,objectUrl=previewUrl;
 try{
  const dimensions=snapshot.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);if(!dimensions)throw new Error('image_size');
  const bitmap=new Image();bitmap.src=objectUrl;await bitmap.decode();if(current!==revision)return;
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(Number(dimensions[1]));canvas.height=Math.ceil(Number(dimensions[2]));
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas_unavailable');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  canvas.toBlob(blob=>{if(blob&&current===revision)download(blob,'png');else if(current===revision)showError(null);},'image/png');
 }catch(error){if(current===revision)showError(error);}
});
document.querySelector('#build-url')!.addEventListener('click',()=>{
 if(!form.reportValidity()||!generate())return;
 const request=input(),params=new URLSearchParams({scale:String(request.scale),label:request.label?'1':'0'});
 if(request.type==='epc')for(const [key,value] of Object.entries(request.payment!)){if(value)params.set(key,value);}
 else params.set('text',request.text!);
 try{
  const base=(root.dataset.apiBase||'').replace(/\/$/,'');
  for(const extension of ['png','svg']){
   const url=new URL(`${base}/${request.type}.${extension}`);url.search=params.toString();
   if(!['https:','http:'].includes(url.protocol))throw new Error('url');
   document.querySelector<HTMLInputElement>(`#${extension}-url`)!.value=url.href;
  }
  urls.hidden=false;
 }catch(error){showError(error);}
});
for(const button of copyButtons)button.addEventListener('click',async()=>{
 const field=document.getElementById(button.dataset.copyUrl!) as HTMLInputElement;
 if(!field.value||urls.hidden)return;
 const attempt=++copyAttempt;
 hideErrorToast();
 copyStatus.textContent='';
 for(const copyButton of copyButtons)delete copyButton.dataset.copied;
 try{
  await navigator.clipboard.writeText(field.value);
  if(attempt!==copyAttempt)return;
  button.dataset.copied='true';
  copyStatus.textContent=`${field.id==='png-url'?'PNG':'SVG'}: ${t.copied}`;
 }catch{
  if(attempt!==copyAttempt)return;
  field.focus();field.select();showErrorToast(t.copyError);
 }
});
window.addEventListener('pagehide',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);clearTimeout(timer);});

enhanceScaleSlider(form);

// Do not accept clicks before the encoder bundle and its listeners are ready.
document.querySelectorAll<HTMLButtonElement>('[data-generator-action]').forEach(button=>{button.disabled=false;});
root.dataset.ready='true';
