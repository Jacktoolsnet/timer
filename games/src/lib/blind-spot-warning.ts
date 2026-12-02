import {blindSpotLit,type BlindSpotState} from './blind-spot';
/** Screen-space amber lamps: stay beside the road at half the stage height,
 * independent of cockpit motion, aspect ratio or fullscreen. Below menus and
 * pointer-transparent; no flashing symbols or extra gameplay overlays. */
export function createBlindSpotWarnings(stage:HTMLElement){
 const root=document.createElement('div');root.className='blind-spot-warnings';root.setAttribute('aria-hidden','true');
 root.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden';
 const lights=(['left','right'] as const).map(side=>{
  const light=document.createElement('div');light.className='blind-spot-warning';light.dataset.side=side;
  light.style.cssText=`position:absolute;top:50%;${side}:clamp(10px,2%,28px);transform:translateY(-50%);width:clamp(8px,1.1vw,12px);height:clamp(42px,10%,72px);border:1px solid #ffc96a;border-radius:999px;background:linear-gradient(90deg,#ff9b20,#ffe1a0 50%,#ffa020);box-shadow:0 0 7px 2px #ffae46cc,0 0 23px 7px #ff890075,0 0 48px 12px #ff89002b;opacity:0`;
  root.append(light);return light;
 });
 stage.append(root);
 return {lights,update(state:BlindSpotState,time:number,reducedMotion=false){
  lights[0].style.opacity=blindSpotLit(state.left,time,reducedMotion)?'1':'0';
  lights[1].style.opacity=blindSpotLit(state.right,time,reducedMotion)?'1':'0';
 },dispose(){root.remove();}};
}
