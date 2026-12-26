import {qrToolsText} from '../lib/qr-tools-text';
import type {Language} from '../lib/i18n';
import {hideErrorToast,showErrorToast} from './error-toast';
import {createCameraReader} from './camera-reader';
import {scanResultsText,type ScanDetection,type ScanResponse} from '../lib/scan-results';
const root=document.querySelector<HTMLElement>('#barcode-reader')!,t=qrToolsText[root.dataset.lang as Language].reader;
const fileInput=document.querySelector<HTMLInputElement>('#reader-file')!,drop=document.querySelector<HTMLElement>('#reader-drop')!;
const image=document.querySelector<HTMLImageElement>('#reader-image')!,imageArea=image.parentElement!,filename=document.querySelector<HTMLElement>('#reader-filename')!;
const status=document.querySelector<HTMLElement>('#reader-status')!,clearButton=document.querySelector<HTMLButtonElement>('#reader-clear')!;
const resultArea=document.querySelector<HTMLElement>('#reader-result')!,empty=document.querySelector<HTMLElement>('#reader-empty')!;
const list=document.querySelector<HTMLOListElement>('#reader-results')!,template=document.querySelector<HTMLTemplateElement>('#reader-code-template')!;
const count=document.querySelector<HTMLElement>('#reader-count')!,allActions=document.querySelector<HTMLElement>('#reader-all-actions')!;
const copyAll=document.querySelector<HTMLButtonElement>('#reader-copy-all')!,downloadAll=document.querySelector<HTMLButtonElement>('#reader-download-all')!,copyStatus=document.querySelector<HTMLElement>('#reader-copy-status')!;
let revision=0,copyAttempt=0,url='',worker:Worker|undefined,timeout:ReturnType<typeof setTimeout>|undefined,results:ScanDetection[]=[];
function stop(){worker?.terminate();worker=undefined;clearTimeout(timeout);timeout=undefined;resultArea.setAttribute('aria-busy','false');}
function reset(){
 revision++;copyAttempt++;stop();camera.stop();image.removeAttribute('src');imageArea.hidden=true;filename.textContent='';
 if(url){URL.revokeObjectURL(url);url='';}
 results=[];document.getElementById('reader-manual-copy')?.remove();list.replaceChildren();count.textContent='';count.hidden=true;allActions.hidden=true;empty.hidden=false;
 clearButton.disabled=true;status.textContent='';copyStatus.textContent='';hideErrorToast();
 delete drop.dataset.dragging;
}
function downloadText(value:string,name:string){
 const link=document.createElement('a'),objectUrl=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));
 link.href=objectUrl;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),30_000);
}
async function copyText(value:string,feedback:HTMLElement,field?:HTMLTextAreaElement){
 const current=revision,attempt=++copyAttempt;
 document.getElementById('reader-manual-copy')?.remove();
 hideErrorToast();
 copyStatus.textContent='';for(const status of list.querySelectorAll('[data-result-copy-status]'))status.textContent='';
 try{await navigator.clipboard.writeText(value);if(current===revision&&attempt===copyAttempt)feedback.textContent=t.copied;}
 catch{
  if(current!==revision||attempt!==copyAttempt)return;
  if(field){field.focus();field.select();}else{
   const manual=document.createElement('textarea');manual.id='reader-manual-copy';manual.value=value;manual.readOnly=true;manual.rows=6;manual.setAttribute('aria-label',t.result);copyStatus.before(manual);manual.focus();manual.select();
  }
  showErrorToast(t.copyError);
 }
}
function showResults(values:ScanDetection[],limitReached:boolean){
 results=values;list.replaceChildren();empty.hidden=values.length>0;allActions.hidden=values.length<2;
 count.hidden=false;count.textContent=(values.length===1?t.foundOne:t.found.replace('{count}',String(values.length)))+(limitReached?' '+t.limitReached:'');
 for(const [index,result] of values.entries()){
  const fragment=template.content.cloneNode(true) as DocumentFragment;
  const field=fragment.querySelector<HTMLTextAreaElement>('[data-reader-text]')!,label=fragment.querySelector<HTMLLabelElement>('[data-result-label]')!;
  const feedback=fragment.querySelector<HTMLElement>('[data-result-copy-status]')!;
  field.id=`reader-text-${index+1}`;field.value=result.text;field.rows=Math.min(8,Math.max(3,result.text.split(/\r?\n/).length));
  label.htmlFor=field.id;label.textContent=`${t.result} ${index+1}`;
  fragment.querySelector('[data-result-number]')!.textContent=String(index+1);fragment.querySelector('[data-reader-format]')!.textContent=result.format;
  const copy=fragment.querySelector<HTMLButtonElement>('[data-copy-result]')!,download=fragment.querySelector<HTMLButtonElement>('[data-download-result]')!;
  copy.setAttribute('aria-label',`${t.copy} (${index+1})`);download.setAttribute('aria-label',`${t.download} (${index+1})`);
  copy.addEventListener('click',()=>{void copyText(result.text,feedback,field);});
  download.addEventListener('click',()=>downloadText(result.text,values.length===1?'jacktools-barcode.txt':`jacktools-barcode-${index+1}.txt`));
  list.append(fragment);
 }
}
function error(message:string){stop();status.textContent='';showErrorToast(message);}
async function read(file:File){
 reset();fileInput.value='';clearButton.disabled=false;const current=revision;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>10*1024*1024){error(t.invalid);return;}
 status.textContent=t.working;resultArea.setAttribute('aria-busy','true');
 try{
  // Check raster signatures as well as MIME labels; never load SVG/HTML renamed as PNG.
  const header=new Uint8Array(await file.slice(0,12).arrayBuffer());if(current!==revision)return;
  const match=(offset:number,bytes:number[])=>bytes.every((byte,index)=>header[offset+index]===byte);
  const valid=file.type==='image/png'?match(0,[137,80,78,71,13,10,26,10]):file.type==='image/jpeg'?match(0,[255,216,255]):match(0,[82,73,70,70])&&match(8,[87,69,66,80]);
  if(!valid){error(t.invalid);return;}
  url=URL.createObjectURL(file);image.src=url;await image.decode();if(current!==revision)return;
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h||w*h>16_000_000||w>8192||h>8192){image.removeAttribute('src');URL.revokeObjectURL(url);url='';error(t.invalid);return;}
  filename.textContent=file.name;imageArea.hidden=false;
  const scale=Math.min(1,2048/Math.max(w,h)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('canvas');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);canvas.width=canvas.height=0;
  try{worker=new Worker(new URL('./barcode-reader.worker.ts',import.meta.url),{type:'module'});}catch{error(t.unavailable);return;}
  worker.onmessage=(event:MessageEvent<ScanResponse>)=>{
   if(current!==revision)return;
   stop();
   if(!event.data.ok){error(t.unavailable);return;}
   if(!event.data.results?.length){error(t.notFound);return;}
   showResults(event.data.results,!!event.data.limitReached);status.textContent='';
  };
  worker.onerror=event=>{event.preventDefault();if(current===revision)error(t.unavailable);};
  timeout=setTimeout(()=>{if(current===revision)error(t.timeout);},12_000);
  worker.postMessage({data:pixels.data,width:pixels.width,height:pixels.height},[pixels.data.buffer]);
 }catch{if(current===revision){if(url){image.removeAttribute('src');URL.revokeObjectURL(url);url='';}error(t.invalid);}}
}
const camera=createCameraReader(root.dataset.lang as Language,{onStart:reset,onResults:(values,limitReached)=>{showResults(values,limitReached);clearButton.disabled=false;},onError:error});
fileInput.addEventListener('change',()=>{const file=fileInput.files?.[0];if(file)void read(file);});
clearButton.addEventListener('click',()=>{reset();fileInput.value='';fileInput.focus();});
for(const type of ['dragenter','dragover'])drop.addEventListener(type,event=>{event.preventDefault();drop.dataset.dragging='true';});
drop.addEventListener('dragleave',event=>{if(!drop.contains((event as DragEvent).relatedTarget as Node|null))delete drop.dataset.dragging;});
drop.addEventListener('drop',event=>{
 event.preventDefault();delete drop.dataset.dragging;
 const files=(event as DragEvent).dataTransfer?.files;
 if(files?.length===1)void read(files[0]);else{reset();error(t.invalid);}
});
copyAll.addEventListener('click',()=>{if(results.length)void copyText(scanResultsText(results),copyStatus);});
downloadAll.addEventListener('click',()=>{if(results.length)downloadText(scanResultsText(results),'jacktools-barcodes.txt');});
window.addEventListener('pagehide',()=>{reset();fileInput.value='';});
fileInput.disabled=false;root.dataset.ready='true';
