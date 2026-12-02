import {bikeLean} from './race-vehicle.ts';
/** Simulation-clock view dynamics: pause/resize never advances the roll.
 * Camera follows most of the lean; only the head compensation remains visible
 * between cockpit and camera, rather than banking the motorcycle twice. */
export function createBikeView(){
 let last:number|undefined,lean=0;
 return {update(time:number,speed:number,lateralG:number,enabled:boolean,reduced=false){
  if(!Number.isFinite(time)){lean=0;last=undefined;return {lean:0,camera:0,cockpit:0};}
  if(!enabled||last!==undefined&&time<last){lean=0;last=undefined;}
  const dt=enabled&&last!==undefined?Math.max(0,Math.min(.25,time-last)):0;
  last=enabled?time:undefined;
  const target=enabled?bikeLean(speed,lateralG):0;
  const delta=(target-lean)*(1-Math.exp(-dt*4.5));
  const maxStep=1.25*dt; // At least ~1 second to change from full left to full right.
  lean+=Math.max(-maxStep,Math.min(maxStep,delta));
  const camera=-lean*(reduced?.2:.8);
  return {lean,camera,cockpit:-lean-camera};
 }};
}
