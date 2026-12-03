import {emptyControls,type Controls} from './race-engine.ts';
const clamp=(value:number)=>Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0;
const axis=(value:number)=>{const v=clamp(value),dead=.12;return Math.abs(v)<=dead?0:Math.sign(v)*(Math.abs(v)-dead)/(1-dead);};
/** Independent axes: unlike a circular joystick, a diagonal can deliver both
 * full steering and full throttle/braking. The quiet centre prevents drift. */
export function touchpadControls(x:number,y:number):Controls{
 const lateral=axis(x),vertical=axis(y),steer=lateral;
 const throttle=Math.max(0,-vertical),braking=Math.max(0,vertical);
 return {...emptyControls(),steer,throttle,braking,left:steer<0,right:steer>0,gas:throttle>0,brake:braking>0};
}
/** Reach full input after at most 60 CSS pixels, independent of pad size. */
export function touchpadPosition(x:number,y:number,rect:{left:number;top:number;width:number;height:number}){
 if(rect.width<=0||rect.height<=0)return {x:0,y:0};
 return {x:clamp((x-rect.left-rect.width/2)/Math.min(60,rect.width*.3)),y:clamp((y-rect.top-rect.height/2)/Math.min(60,rect.height*.3))};
}
/** A single captured thumb owns the pad until release/cancel. No listeners on
 * the page's scrolling area and no stored driving preferences are required. */
export function createRaceTouchpad(surface:HTMLElement,enabled:()=>boolean,engage:()=>void=()=>{}){
 let pointer:number|null=null,input:Controls=emptyControls();
 function paint(x=0,y=0){
  surface.style.setProperty('--thumb-x',(Number.isFinite(x)?x:0)+'px');surface.style.setProperty('--thumb-y',(Number.isFinite(y)?y:0)+'px');
  surface.dataset.active=String(pointer!==null);surface.dataset.steer=String(input.steer??0);surface.dataset.throttle=String(input.throttle??0);surface.dataset.braking=String(input.braking??0);
 }
 function reset(){
  const captured=pointer;pointer=null;input=emptyControls();paint();
  if(captured!==null&&surface.hasPointerCapture(captured))surface.releasePointerCapture(captured);
 }
 function update(event:PointerEvent){
  const rect=surface.getBoundingClientRect(),p=touchpadPosition(event.clientX,event.clientY,rect);
  input=touchpadControls(p.x,p.y);
  // The drawing is only a reference. Capture keeps driving outside its edges;
  // the thumb follows the finger while each actual input saturates at 100%.
  paint(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2);
 }
 function down(event:PointerEvent){
  if(!enabled()||event.pointerType==='mouse'&&event.button!==0)return;
  event.preventDefault();if(pointer!==null)return;
  pointer=event.pointerId;surface.setPointerCapture(pointer);engage();update(event);
 }
 function move(event:PointerEvent){
  if(event.pointerId!==pointer)return;event.preventDefault();
  if(!enabled()){reset();return;}update(event);
 }
 function up(event:PointerEvent){if(event.pointerId===pointer)reset();}
 function hidden(){if(document.hidden)reset();}
 const context=(event:Event)=>event.preventDefault();
 surface.addEventListener('pointerdown',down);surface.addEventListener('pointermove',move);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,up as EventListener);
 surface.addEventListener('contextmenu',context);window.addEventListener('blur',reset);window.addEventListener('resize',reset);document.addEventListener('visibilitychange',hidden);
 paint();
 return {reset,read():Controls|null{if(pointer===null)return null;if(!enabled()||!surface.hasPointerCapture(pointer)){reset();return null;}return {...input};},dispose(){
  reset();surface.removeEventListener('pointerdown',down);surface.removeEventListener('pointermove',move);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.removeEventListener(name,up as EventListener);
  surface.removeEventListener('contextmenu',context);window.removeEventListener('blur',reset);window.removeEventListener('resize',reset);document.removeEventListener('visibilitychange',hidden);
 }};
}
