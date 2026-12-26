import type {Language} from '../lib/i18n';
import {cameraText} from '../lib/camera-text';
import type {ScanDetection,ScanResponse} from '../lib/scan-results';

/** Video-only, explicit opt-in capture. One frame at a time; stop on the first successful frame. */
export function createCameraReader(lang:Language,callbacks:{onStart:()=>void;onResults:(results:ScanDetection[],limitReached:boolean)=>void;onError:(message:string)=>void}){
 const t=cameraText[lang],root=document.querySelector<HTMLElement>('#reader-camera')!;
 const startButton=document.querySelector<HTMLButtonElement>('#reader-camera-start')!,stopButton=document.querySelector<HTMLButtonElement>('#reader-camera-stop')!;
 const video=document.querySelector<HTMLVideoElement>('#reader-video')!,preview=video.parentElement!;
 const status=document.querySelector<HTMLElement>('#reader-camera-status')!,hint=document.querySelector<HTMLElement>('#reader-camera-hint')!;
 const choice=document.querySelector<HTMLElement>('#reader-camera-choice')!,select=document.querySelector<HTMLSelectElement>('#reader-camera-device')!;
 const supported=window.isSecureContext&&typeof navigator.mediaDevices?.getUserMedia==='function';
 let generation=0,stream:MediaStream|undefined,worker:Worker|undefined;
 let nextFrame:ReturnType<typeof setTimeout>|undefined,deadline:ReturnType<typeof setTimeout>|undefined,startup:ReturnType<typeof setTimeout>|undefined;
 function stop(){
  generation++;clearTimeout(nextFrame);clearTimeout(deadline);clearTimeout(startup);
  worker?.terminate();worker=undefined;stream?.getTracks().forEach(track=>track.stop());stream=undefined;
  video.pause();video.srcObject=null;preview.hidden=true;
  const restore=document.activeElement===stopButton||document.activeElement===select;
  stopButton.disabled=true;select.disabled=true;startButton.disabled=!supported;
  root.dataset.state='idle';status.textContent='';if(restore)startButton.focus({preventScroll:true});
 }
 function fail(message:string){stop();callbacks.onError(message);}
 async function start(deviceId?:string){
  stop();callbacks.onStart();if(!supported){fail(t.unsupported);return;}
  const current=++generation;
  startButton.disabled=true;stopButton.disabled=false;status.textContent=t.requesting;root.dataset.state='requesting';
  try{
   const acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:1280},height:{ideal:720},...(deviceId?{deviceId:{exact:deviceId}}:{facingMode:{ideal:'environment'}})}});
   // Permission prompts cannot be aborted; release a late grant after Stop/navigation immediately.
   if(current!==generation){acquired.getTracks().forEach(track=>track.stop());return;}
   stream=acquired;
   for(const track of acquired.getVideoTracks())track.addEventListener('ended',()=>{if(current===generation)fail(t.busy);},{once:true});
   video.srcObject=acquired;preview.hidden=false;
   startup=setTimeout(()=>{if(current===generation)fail(t.timeout);},8000);
   await video.play();if(current!==generation)return;
   worker=new Worker(new URL('./barcode-reader.worker.ts',import.meta.url),{type:'module'});
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('canvas');
   function frame(){
    if(current!==generation)return;if(document.hidden){stop();return;}
    if(video.readyState<2||!video.videoWidth||!video.videoHeight){nextFrame=setTimeout(frame,100);return;}
    clearTimeout(startup);if(status.textContent!==t.scanning)status.textContent=t.scanning;root.dataset.state='scanning';
    try{
     const scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight));
     canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));ctx!.drawImage(video,0,0,canvas.width,canvas.height);
     const pixels=ctx!.getImageData(0,0,canvas.width,canvas.height);
     deadline=setTimeout(()=>{if(current===generation)fail(t.timeout);},12_000);
     worker!.postMessage({data:pixels.data,width:pixels.width,height:pixels.height},[pixels.data.buffer]);
    }catch{if(current===generation)fail(t.unavailable);}
   }
   worker.onmessage=(event:MessageEvent<ScanResponse>)=>{
    if(current!==generation)return;clearTimeout(deadline);
    if(!event.data.ok){fail(t.unavailable);return;}
    if(event.data.results?.length){stop();status.textContent=t.complete;callbacks.onResults(event.data.results,!!event.data.limitReached);}
    else nextFrame=setTimeout(frame,350);
   };
   worker.onerror=event=>{event.preventDefault();if(current===generation)fail(t.unavailable);};frame();
   // Enumeration is optional and happens only after the user has granted camera access.
   void navigator.mediaDevices.enumerateDevices?.().then(devices=>{
    if(current!==generation)return;
    const cameras=devices.filter(device=>device.kind==='videoinput'&&device.deviceId);
    select.replaceChildren(...cameras.map((device,index)=>new Option(device.label||`${t.camera} ${index+1}`,device.deviceId)));
    const activeId=acquired.getVideoTracks()[0]?.getSettings().deviceId||deviceId;
    select.value=cameras.find(device=>device.deviceId===activeId)?.deviceId||cameras[0]?.deviceId||'';
    choice.hidden=cameras.length<2;select.disabled=cameras.length<2;
   }).catch(()=>{if(current===generation)choice.hidden=true;});
  }catch(error){
   if(current!==generation)return;const name=error&&typeof error==='object'&&'name' in error?String(error.name):'';
   fail(name==='NotAllowedError'||name==='SecurityError'?t.denied:name==='NotFoundError'||name==='OverconstrainedError'?t.missing:name==='NotReadableError'||name==='AbortError'?t.busy:t.unavailable);
  }
 }
 startButton.addEventListener('click',()=>{void start();});
 stopButton.addEventListener('click',()=>{stop();status.textContent=t.stopped;});
 select.addEventListener('change',()=>{if(select.value)void start(select.value);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
 startButton.disabled=!supported;if(!supported)hint.textContent=t.unsupported;root.dataset.state='idle';return {stop};
}
