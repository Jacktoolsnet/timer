import {emptyControls,type Controls} from './race-engine.ts';
type DriveKey='gas'|'brake'|'left'|'right';
export function keypadControls(held:ReadonlySet<DriveKey>):Controls{
 const gas=held.has('gas'),brake=held.has('brake'),left=held.has('left'),right=held.has('right');
 return {...emptyControls(),gas,brake,left,right,throttle:Number(gas),braking:Number(brake),steer:Number(right)-Number(left)};
}
/** Multiple captured fingers may hold steering and a pedal independently. */
export function createRaceKeypad(surface:HTMLElement,enabled:()=>boolean,engage:()=>void=()=>{}){
 const buttons=Array.from(surface.querySelectorAll<HTMLButtonElement>('[data-drive]'));
 const held=new Map<number,{button:HTMLButtonElement;key:DriveKey}>();
 function paint(){for(const button of buttons)button.dataset.pressed=String([...held.values()].some(value=>value.button===button));}
 function release(id:number){const value=held.get(id);held.delete(id);if(value?.button.hasPointerCapture(id))value.button.releasePointerCapture(id);paint();}
 function reset(){for(const id of [...held.keys()])release(id);}
 function down(event:PointerEvent){
  if(!enabled()||event.pointerType==='mouse'&&event.button!==0)return;
  const button=(event.target as Element).closest<HTMLButtonElement>('[data-drive]');if(!button||!surface.contains(button))return;
  event.preventDefault();if(held.has(event.pointerId))return;
  held.set(event.pointerId,{button,key:button.dataset.drive as DriveKey});button.setPointerCapture(event.pointerId);engage();paint();
 }
 function up(event:PointerEvent){if(held.has(event.pointerId)){event.preventDefault();release(event.pointerId);}}
 function hidden(){if(document.hidden)reset();}
 const context=(event:Event)=>event.preventDefault();
 surface.addEventListener('pointerdown',down);for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,up as EventListener);
 surface.addEventListener('contextmenu',context);window.addEventListener('blur',reset);window.addEventListener('resize',reset);document.addEventListener('visibilitychange',hidden);paint();
 return {reset,read():Controls|null{
  if(!enabled()){reset();return null;}
  for(const [id,value] of held)if(!value.button.hasPointerCapture(id))release(id);
  return held.size?keypadControls(new Set([...held.values()].map(value=>value.key))):null;
 },dispose(){reset();surface.removeEventListener('pointerdown',down);for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.removeEventListener(name,up as EventListener);surface.removeEventListener('contextmenu',context);window.removeEventListener('blur',reset);window.removeEventListener('resize',reset);document.removeEventListener('visibilitychange',hidden);}};
}
