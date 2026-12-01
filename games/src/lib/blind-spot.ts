import {CAR_WIDTH} from './race-engine.ts';
export type BlindSpotState={left:boolean;right:boolean};
type Car={distance:number;offset:number;heading:number};
type Point={x:number;y:number;z:number};
export const BLIND_SPOT_REAR=12,BLIND_SPOT_FRONT=3.5,BLIND_SPOT_WIDTH=7.5;
/** Physical driver-relative side/rear quarters, not map north or screen X.
 * Course-distance gating excludes a neighbouring circuit leg; the world-space
 * check follows bends, heading and elevation, including the start/finish seam. */
export function blindSpots(player:Car,opponents:readonly Pick<Car,'distance'|'offset'>[],point:(distance:number,offset:number)=>Point,length?:number,bank=0):BlindSpotState{
 const result={left:false,right:false},origin=point(player.distance,player.offset);
 const sin=Math.sin(player.heading),cos=Math.cos(player.heading);
 for(const other of opponents){
  let gap=other.distance-player.distance;
  if(length)gap=((gap+length/2)%length+length)%length-length/2;
  if(Math.abs(gap)>30)continue;
  const p=point(other.distance,other.offset),dx=p.x-origin.x,dz=p.z-origin.z;
  const horizontal=dx*cos-dz*sin,vertical=(p.y-origin.y)*Math.cos(bank)-horizontal*Math.sin(bank);
  if(Math.abs(vertical)>3)continue;
  const forward=dx*sin+dz*cos,right=horizontal*Math.cos(bank)+(p.y-origin.y)*Math.sin(bank);
  if(forward< -BLIND_SPOT_REAR||forward>BLIND_SPOT_FRONT||Math.abs(right)<CAR_WIDTH/2||Math.abs(right)>BLIND_SPOT_WIDTH)continue;
  if(right<0)result.left=true;else result.right=true;
 }
 return result;
}
/** Two pulses per second, frozen with simulation time. Reduced motion remains
 * steadily illuminated rather than removing this safety cue. */
export function blindSpotLit(active:boolean,time:number,reducedMotion=false){
 return active&&(reducedMotion||((time% .5)+.5)% .5<.28);
}
