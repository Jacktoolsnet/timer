import bwipjs from 'bwip-js/browser';
import {BarcodeInputError,captionDrawing,planBarcode,type BarcodeRequest,type BarcodePlan} from '../../../backend/src/barcode-core';
import {barcodeText} from '../lib/barcode-text';
import type {Language} from '../lib/i18n';
const root=document.querySelector<HTMLElement>('#generator')!;
const t=barcodeText[root.dataset.lang as Language];
const form=document.querySelector<HTMLFormElement>('#barcode-form')!;
const image=document.querySelector<HTMLImageElement>('#barcode-image')!;
const placeholder=document.querySelector<HTMLElement>('#preview-placeholder')!;
const status=document.querySelector<HTMLElement>('#barcode-status')!;
const png=document.querySelector<HTMLButtonElement>('#download-png')!,svg=document.querySelector<HTMLButtonElement>('#download-svg')!;
const urls=document.querySelector<HTMLElement>('#image-urls')!;
let source='',previewUrl='',plan:BarcodePlan|undefined,timer:ReturnType<typeof setTimeout>|undefined,revision=0;
function input():BarcodeRequest {
 const data=new FormData(form),value=(key:string)=>String(data.get(key)||'');
 return {type:root.dataset.type!,text:value('text'),scale:Number(value('scale')),label:data.has('label'),payment:root.dataset.type==='epc'?{name:value('name'),iban:value('iban'),bic:value('bic'),amount:value('amount'),message:value('message'),reference:value('reference')}:undefined};
}
function showError(error:unknown){
 status.textContent=error instanceof BarcodeInputError?t.errors[error.code as keyof typeof t.errors]||t.invalid:t.invalid;
 status.dataset.error='true';
}
function invalidate(){
 revision++;source='';plan=undefined;png.disabled=svg.disabled=true;image.hidden=true;image.removeAttribute('src');placeholder.hidden=false;urls.hidden=true;
 for(const field of urls.querySelectorAll<HTMLInputElement>('input'))field.value='';
 document.querySelector('#copy-status')!.textContent='';
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl='';}
 status.textContent='';delete status.dataset.error;
}
function generate():boolean {
 clearTimeout(timer);invalidate();
 try{
  plan=planBarcode(input());
  source=bwipjs.render(plan.options,captionDrawing(bwipjs.drawingSVG(),plan));
  previewUrl=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
  image.src=previewUrl;image.hidden=false;placeholder.hidden=true;png.disabled=svg.disabled=false;
  status.textContent=t.ready;return true;
 }catch(error){plan=undefined;source='';showError(error);return false;}
}
form.addEventListener('submit',event=>{event.preventDefault();generate();});
form.addEventListener('input',()=>{clearTimeout(timer);invalidate();timer=setTimeout(()=>{if(form.checkValidity())generate();},350);});
document.querySelector<HTMLButtonElement>('#use-example')?.addEventListener('click',event=>{
 form.querySelector<HTMLTextAreaElement>('[name=text]')!.value=(event.currentTarget as HTMLElement).dataset.example!;generate();
});
function download(blob:Blob,extension:string){
 const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`jacktools-${root.dataset.type}.${extension}`;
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
document.querySelector('#copy-url')!.addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(document.querySelector<HTMLInputElement>('#png-url')!.value);document.querySelector('#copy-status')!.textContent=t.copied;}
 catch{document.querySelector('#copy-status')!.textContent=t.copyError;}
});
const search=document.querySelector<HTMLInputElement>('#format-search')!,category=document.querySelector<HTMLSelectElement>('#format-category')!;
function filter(){
 let count=0;
 for(const card of document.querySelectorAll<HTMLAnchorElement>('[data-format]')){
  card.hidden=!card.dataset.format!.includes(search.value.trim().toLowerCase())||!!category.value&&card.dataset.category!==category.value;
  if(!card.hidden)count++;
 }
 document.querySelector('#format-count')!.textContent=`${count} / ${document.querySelectorAll('[data-format]').length}`;
 (document.querySelector('#no-formats') as HTMLElement).hidden=count>0;
}
search.addEventListener('input',filter);category.addEventListener('change',filter);
window.addEventListener('pagehide',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);clearTimeout(timer);});
