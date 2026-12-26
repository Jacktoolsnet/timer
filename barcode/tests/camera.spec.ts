import {test,expect,type Page} from '@playwright/test';
import bwipNode from 'bwip-js/node';
import {planBarcode,captionDrawing} from '../../backend/src/barcode-core';
import {cameraText} from '../src/lib/camera-text';

type Mode='codes'|'blank'|'pending'|'NotAllowedError'|'NotFoundError'|'NotReadableError';
declare global {interface Window {cameraTest:{mode:Mode;requests:MediaStreamConstraints[];streams:MediaStream[];enumerations:number;grant?:()=>void}}}
const values=['Grüße aus der Kamera','https://example.com/do-not-open'];
async function mockCamera(page:Page,mode:Mode='codes'){
 const images=await Promise.all(values.map(async text=>{const plan=planBarcode({type:'qrcode',text,scale:4});return (await bwipNode.render(plan.options,captionDrawing(bwipNode.drawingZlibPng(),plan,bwipNode))).toString('base64');}));
 await page.addInitScript(({mode,images})=>{
  const state=window.cameraTest={mode,requests:[] as MediaStreamConstraints[],streams:[] as MediaStream[],enumerations:0,grant:undefined as (()=>void)|undefined};
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{
   getUserMedia:async(constraints:MediaStreamConstraints)=>{
    state.requests.push(constraints);
    if(state.mode.startsWith('Not'))throw new DOMException('test',state.mode);
    if(state.mode==='pending')await new Promise<void>(resolve=>{state.grant=resolve;});
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=720;const ctx=canvas.getContext('2d')!;
    const bitmaps=await Promise.all(images.map(async source=>{const image=new Image();image.src=`data:image/png;base64,${source}`;await image.decode();return image;}));
    const draw=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,960,720);if(state.mode==='codes')bitmaps.forEach((image,i)=>ctx.drawImage(image,80+i*460,180));};
    draw();const stream=canvas.captureStream(10),track=stream.getVideoTracks()[0],timer=setInterval(draw,100);
    const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();};
    track.getSettings=()=>({deviceId:typeof constraints.video==='object'&&typeof constraints.video.deviceId==='object'&&'exact' in constraints.video.deviceId?String(constraints.video.deviceId.exact):'rear'});
    state.streams.push(stream);return stream;
   },
   enumerateDevices:async()=>{state.enumerations++;return [{kind:'videoinput',deviceId:'rear',label:'Rear camera'},{kind:'videoinput',deviceId:'front',label:'Front camera'}];}
  }});
 },{mode,images});
}
const ended=async(page:Page)=>expect.poll(()=>page.evaluate(()=>window.cameraTest.streams.length>0&&window.cameraTest.streams.every(stream=>stream.getTracks().every(track=>track.readyState==='ended')))).toBe(true);
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});

test('camera is explicit opt-in, decodes real video frames locally and stops after a multi-code result in four languages',async({page})=>{
 await mockCamera(page);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/read/`);await expect(page.locator('#reader-camera-start')).toBeEnabled();
  expect(await page.evaluate(()=>[window.cameraTest.requests.length,window.cameraTest.enumerations])).toEqual([0,0]);
  await expect(page.locator('#reader-camera-start')).toHaveAccessibleName(cameraText[lang].start);
  await expect(page.locator('#reader-video')).toHaveAttribute('playsinline','');
  await page.locator('#reader-camera-start').click();
  await expect(page.locator('.reader-code')).toHaveCount(2,{timeout:20_000});
  expect((await page.locator('[data-reader-text]').evaluateAll(elements=>elements.map(element=>(element as HTMLTextAreaElement).value))).sort()).toEqual([...values].sort());
  await ended(page);await expect(page.locator('#reader-video')).toHaveJSProperty('srcObject',null);
  await expect(page.locator('#reader-camera-start')).toBeEnabled();await expect(page.locator('#reader-camera-stop')).toBeDisabled();
  await expect(page.locator('#reader-camera-status')).toHaveText(cameraText[lang].complete);
  expect(await page.evaluate(()=>window.cameraTest.requests[0])).toMatchObject({audio:false,video:{facingMode:{ideal:'environment'}}});
  expect(await page.evaluate(()=>Object.keys(localStorage))).toHaveLength(0);
  await page.locator('#reader-clear').click();await expect(page.locator('.reader-code')).toHaveCount(0);
 }
});

test('blank frames keep scanning quietly, camera selection releases the old stream, and Stop releases everything',async({page})=>{
 await mockCamera(page,'blank');await page.goto('/de/read/');await page.locator('#reader-camera-start').click();
 await expect(page.locator('#reader-camera')).toHaveAttribute('data-state','scanning');
 await expect(page.locator('#reader-camera-device')).toBeEnabled();await page.locator('#reader-camera-device').selectOption('front');
 await expect.poll(()=>page.evaluate(()=>window.cameraTest.streams.length)).toBe(2);
 expect(await page.evaluate(()=>window.cameraTest.streams[0].getTracks().every(t=>t.readyState==='ended'))).toBe(true);
 expect(await page.evaluate(()=>window.cameraTest.requests[1])).toMatchObject({audio:false,video:{deviceId:{exact:'front'}}});
 await expect(page.locator('#reader-camera')).toHaveAttribute('data-state','scanning');
 await page.waitForTimeout(600);await expect(page.locator('#barcode-toast')).toBeHidden();
 await page.locator('#reader-camera-stop').click();await ended(page);await expect(page.locator('#reader-camera-start')).toBeFocused();
 await expect(page.locator('#reader-video')).toHaveJSProperty('srcObject',null);
 await page.waitForTimeout(500);await expect(page.locator('.reader-code')).toHaveCount(0);await expect(page.locator('#barcode-toast')).toBeHidden();
});

for(const [mode,key] of [['NotAllowedError','denied'],['NotFoundError','missing'],['NotReadableError','busy']] as const)test(`camera ${mode} is a localized toast and image upload remains available`,async({page})=>{
 await mockCamera(page,mode);await page.goto('/fr/read/');await page.locator('#reader-camera-start').click();
 await expect(page.locator('#barcode-toast-message')).toHaveText(cameraText.fr[key]);
 await expect(page.locator('#reader-file')).toBeEnabled();await expect(page.locator('#reader-camera-start')).toBeEnabled();await expect(page.locator('#reader-camera-stop')).toBeDisabled();
 expect(await page.evaluate(()=>window.cameraTest.requests.length)).toBe(1);
});

test('stopping a pending permission request releases a late grant instead of restarting the camera',async({page})=>{
 await mockCamera(page,'pending');await page.goto('/de/read/');await page.locator('#reader-camera-start').click();
 await expect(page.locator('#reader-camera')).toHaveAttribute('data-state','requesting');await page.locator('#reader-camera-stop').click();
 await page.evaluate(()=>window.cameraTest.grant?.());await ended(page);
 await expect(page.locator('#reader-camera')).toHaveAttribute('data-state','idle');await expect(page.locator('#reader-video')).toHaveJSProperty('srcObject',null);
 await expect(page.locator('.reader-code')).toHaveCount(0);
});

test('image selection, hidden tabs and pagehide all stop live tracks',async({page})=>{
 await mockCamera(page,'blank');await page.goto('/en/read/');
 for(const action of ['file','hidden','pagehide']){
  await page.locator('#reader-camera-start').click();await expect(page.locator('#reader-camera')).toHaveAttribute('data-state','scanning');
  if(action==='file')await page.locator('#reader-file').setInputFiles({name:'invalid.png',mimeType:'image/png',buffer:Buffer.from('bad')});
  else await page.evaluate(action=>{
   if(action==='hidden'){Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{configurable:true,value:false});}
   else window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
  },action);
  await ended(page);await expect(page.locator('#reader-camera')).toHaveAttribute('data-state','idle');
 }
});

test('unavailable camera API keeps upload usable and camera controls disabled',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined}));
 await page.goto('/es/read/');await expect(page.locator('#reader-camera-start')).toBeDisabled();
 await expect(page.locator('#reader-camera-hint')).toHaveText(cameraText.es.unsupported);await expect(page.locator('#reader-file')).toBeEnabled();
});

test('camera controls, preview and device labels fit all styles and languages at 130% on mobile',async({page})=>{
 await mockCamera(page,'blank');
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/read/`);await page.locator('#reader-camera-start').click();await expect(page.locator('#reader-camera-device')).toBeEnabled();
  for(const style of ['technical','minimal','warm','soft']){
   await page.evaluate(style=>{document.documentElement.dataset.style=style;document.documentElement.dataset.theme='dark';document.documentElement.style.setProperty('--font-scale','1.3');},style);
   for(const width of [1440,820,390,320]){
    await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    for(const id of ['reader-camera-start','reader-camera-stop'])expect(await page.locator('#'+id).evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
   }
  }
  await page.locator('#reader-camera-stop').click();await ended(page);
 }
});

for(const failure of ['unavailable','timeout'] as const)test(`camera decoder ${failure} releases all tracks and shows a toast`,async({page})=>{
 await mockCamera(page,'blank');
 await page.addInitScript(failure=>{
  Object.defineProperty(window,'Worker',{configurable:true,value:class {
   constructor(){if(failure==='unavailable')throw new Error('test worker startup');}
   postMessage(){} terminate(){}
  }});
  const original=window.setTimeout.bind(window);
  window.setTimeout=((handler:TimerHandler,delay?:number,...args:unknown[])=>original(handler,delay===12_000?50:delay,...args)) as typeof window.setTimeout;
 },failure);
 await page.goto('/de/read/');await page.locator('#reader-camera-start').click();
 await expect(page.locator('#barcode-toast-message')).toHaveText(cameraText.de[failure]);await ended(page);
 await expect(page.locator('#reader-video')).toHaveJSProperty('srcObject',null);await expect(page.locator('#reader-camera-start')).toBeEnabled();
});
