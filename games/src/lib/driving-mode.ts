export type DrivingMode='keys'|'touchpad';
export const DRIVING_MODE_KEY='jacktools-racer-driving-mode-v1';
export function validDrivingMode(value:unknown):DrivingMode|null{return value==='keys'||value==='touchpad'?value:null;}
/** CSS pixels, not device pixels. A phone stays compact when rotated sideways. */
export function defaultDrivingMode(width:number,height:number,touch:boolean):DrivingMode{return width<768||touch&&height<500?'touchpad':'keys';}

/** Change detection after the gamepad reader's dead zones/neutral arming.
 * A connected/held controller must not steal the display back from a new touch. */
export function createGamepadActivity(){
 let previous=[0,0,0];
 return (input:{steer?:number;throttle?:number;braking?:number})=>{
  const next=[input.steer??0,input.throttle??0,input.braking??0].map(v=>Number.isFinite(v)?v:0);
  const changed=next.some((v,i)=>Math.abs(v-previous[i])>.05);
  const active=next.some(v=>Math.abs(v)>.05);
  if(changed||!active)previous=next;
  return changed&&active;
 };
}
