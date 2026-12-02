import {bikeLean} from './race-vehicle.ts';
// Temporary isolation test: neither the camera nor the rider cockpit banks.
// Traffic bikes and the driving simulation retain their normal lean/handling.
export const BIKE_COCKPIT_BANKING=false;
/** Simulation-clock bike lean: pause/resize never advances the roll.
 * Camera follow is temporarily disabled to isolate the blank-frame issue.
 * Rider cockpit banking is also disabled for the next controlled comparison. */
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
  return {lean,camera:0,cockpit:BIKE_COCKPIT_BANKING?-lean*(reduced?.2:1):0};
 }};
}
