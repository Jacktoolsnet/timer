import {qrToolsText} from '../lib/qr-tools-text';
import type {Language} from '../lib/i18n';
import type {ScanResult} from '../lib/barcode-reader';
const root=document.querySelector<HTMLElement>('#barcode-reader')!,t=qrToolsText[root.dataset.lang as Language].reader;
const fileInput=document.querySelector<HTMLInputElement>('#reader-file')!,drop=document.querySelector<HTMLElement>('#reader-drop')!;
const image=document.querySelector<HTMLImageElement>('#reader-image')!,imageArea=image.parentElement!,filename=document.querySelector<HTMLElement>('#reader-filename')!;
const status=document.querySelector<HTMLElement>('#reader-status')!,clearButton=document.querySelector<HTMLButtonElement>('#reader-clear')!;
const resultArea=document.querySelector<HTMLElement>('#reader-result')!,empty=document.querySelector<HTMLElement>('#reader-empty')!;
const text=document.querySelector<HTMLTextAreaElement>('#reader-text')!,format=document.querySelector<HTMLElement>('#reader-format')!;
const copy=document.querySelector<HTMLButtonElement>('#reader-copy')!,download=document.querySelector<HTMLButtonElement>('#reader-download')!,copyStatus=document.querySelector<HTMLElement>('#reader-copy-status')!;
let revision=0,copyAttempt=0,url='',worker:Worker|undefined,timeout:ReturnType<typeof setTimeout>|undefined;
function stop(){worker?.terminate();worker=undefined;clearTimeout(timeout);timeout=undefined;resultArea.setAttribute('aria-busy','false');}
function reset(){
 revision++;copyAttempt++;stop();image.removeAttribute('src');imageArea.hidden=true;filename.textContent='';
 if(url){URL.revokeObjectURL(url);url='';}
 text.value='';text.hidden=true;format.hidden=true;format.querySelector('strong')!.textContent='';empty.hidden=false;
 copy.disabled=download.disabled=clearButton.disabled=true;status.textContent='';copyStatus.textContent='';delete status.dataset.error;
 delete drop.dataset.dragging;
}
function error(message:string){stop();status.textContent=message;status.dataset.error='true';}
async function read(file:File){
 reset();fileInput.value='';clearButton.disabled=false;const current=revision;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>10*1024*1024){error(t.invalid);return;}
 status.textContent=t.working;resultArea.setAttribute('aria-busy','true');
 try{
  url=URL.createObjectURL(file);image.src=url;await image.decode();if(current!==revision)return;
  const w=image.naturalWidth,h=image.naturalHeight;
  if(!w||!h||w*h>16_000_000||w>8192||h>8192){image.removeAttribute('src');URL.revokeObjectURL(url);url='';error(t.invalid);return;}
  filename.textContent=file.name;imageArea.hidden=false;
  const scale=Math.min(1,2048/Math.max(w,h)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('canvas');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,gray=new Uint8ClampedArray(canvas.width*canvas.height);
  for(let i=0;i<gray.length;i++)gray[i]=(pixels[4*i]+2*pixels[4*i+1]+pixels[4*i+2])/4;
  canvas.width=canvas.height=0;
  try{worker=new Worker(new URL('./barcode-reader.worker.ts',import.meta.url),{type:'module'});}catch{error(t.unavailable);return;}
  worker.onmessage=(event:MessageEvent<{ok:boolean;result?:ScanResult}>)=>{
   if(current!==revision)return;
   stop();
   if(!event.data.ok||!event.data.result){error(t.notFound);return;}
   text.value=event.data.result.text;format.querySelector('strong')!.textContent=event.data.result.format;
   text.hidden=false;format.hidden=false;empty.hidden=true;copy.disabled=download.disabled=false;status.textContent='';
  };
  worker.onerror=event=>{event.preventDefault();if(current===revision)error(t.unavailable);};
  timeout=setTimeout(()=>{if(current===revision)error(t.timeout);},12_000);
  worker.postMessage({gray,width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))},[gray.buffer]);
 }catch{if(current===revision){if(url){image.removeAttribute('src');URL.revokeObjectURL(url);url='';}error(t.invalid);}}
}
fileInput.addEventListener('change',()=>{const file=fileInput.files?.[0];if(file)void read(file);});
clearButton.addEventListener('click',()=>{reset();fileInput.value='';fileInput.focus();});
for(const type of ['dragenter','dragover'])drop.addEventListener(type,event=>{event.preventDefault();drop.dataset.dragging='true';});
drop.addEventListener('dragleave',event=>{if(!drop.contains((event as DragEvent).relatedTarget as Node|null))delete drop.dataset.dragging;});
drop.addEventListener('drop',event=>{
 event.preventDefault();delete drop.dataset.dragging;
 const files=(event as DragEvent).dataTransfer?.files;
 if(files?.length===1)void read(files[0]);else{reset();error(t.invalid);}
});
copy.addEventListener('click',async()=>{
 if(copy.disabled)return;const current=revision,attempt=++copyAttempt;copyStatus.textContent='';
 try{await navigator.clipboard.writeText(text.value);if(current===revision&&attempt===copyAttempt)copyStatus.textContent=t.copied;}
 catch{if(current===revision&&attempt===copyAttempt){text.focus();text.select();copyStatus.textContent=t.copyError;}}
});
download.addEventListener('click',()=>{
 if(download.disabled)return;
 const link=document.createElement('a'),objectUrl=URL.createObjectURL(new Blob([text.value],{type:'text/plain;charset=utf-8'}));
 link.href=objectUrl;link.download='jacktools-barcode.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),30_000);
});
window.addEventListener('pagehide',()=>{reset();fileInput.value='';});
fileInput.disabled=false;root.dataset.ready='true';
