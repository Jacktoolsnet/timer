import {corneringSpeed} from './race-handling.ts';
export const CIRCUIT_STEERING_CURVATURE=.012; // Extra lock for a real closed circuit's hairpins; identical 18 m/s² tyre grip.
/** Closed, arc-length sampled road. The frame is shared by physics, mesh, AI
 * and map; elevation/banking have explicit slots for the next track version. */
import {pointOnRoad,type RoadFrame,type RoadCourse} from './road-frame.ts';
const points=[[-180,-450],[-180,-240],[-180,40],[-160,320],[-60,490],[180,500],[370,390],[420,190],[340,70],[240,90],[195,210],[70,240],[15,100],[80,-80],[255,-210],[300,-390],[200,-510],[-30,-530]];
const mod=(n:number,length:number)=>((n%length)+length)%length;
function spline(t:number){
 const i=Math.floor(t),f=t-i,p=(j:number)=>points[mod(j,points.length)];
 const [a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)];
 const v=(axis:number)=>.5*((2*b[axis])+(-a[axis]+c[axis])*f+(2*a[axis]-5*b[axis]+4*c[axis]-d[axis])*f*f+(-a[axis]+3*b[axis]-3*c[axis]+d[axis])*f*f*f);
 return {x:v(0),z:v(1)};
}
const steps=points.length*160,table=[{distance:0,...spline(0)}];
for(let i=1;i<=steps;i++){
 const p=spline(i/steps*points.length),previous=table[i-1];table.push({distance:previous.distance+Math.hypot(p.x-previous.x,p.z-previous.z),...p});
}
export const CIRCUIT_LENGTH=table[steps].distance;
function position(distance:number){
 const s=mod(distance+300,CIRCUIT_LENGTH);let lo=0,hi=steps;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(table[mid].distance<=s)lo=mid;else hi=mid;}
 const a=table[lo],b=table[hi],t=(s-a.distance)/(b.distance-a.distance);
 return {x:a.x+(b.x-a.x)*t,y:0,z:a.z+(b.z-a.z)*t};
}
export function angleDifference(a:number,b:number){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
export function circuitFrame(distance:number):RoadFrame{
 const p=position(distance),a=position(distance-1),b=position(distance+1),previous=position(distance-3),next=position(distance+3);
 const heading=Math.atan2(b.x-a.x,b.z-a.z),before=Math.atan2(p.x-previous.x,p.z-previous.z),after=Math.atan2(next.x-p.x,next.z-p.z);
 return {...p,heading,curvature:angleDifference(after,before)/3,bank:0};
}
export const NEON_CIRCUIT:RoadCourse={id:'neon-ring',version:1,length:CIRCUIT_LENGTH,sample:circuitFrame};
export function circuitPoint(distance:number,offset=0,height=0){
 return pointOnRoad(circuitFrame(distance),offset,height);
}
const speedCache=new Map<number,number>();
export function circuitTargetSpeed(distance:number){
 const key=Math.floor(mod(distance,CIRCUIT_LENGTH)/2);
 const cached=speedCache.get(key);if(cached!==undefined)return cached;
 distance=key*2;
 let speed=350/3.6;
 for(let ahead=0;ahead<=220;ahead+=20){
  const bend=Math.abs(circuitFrame(distance+ahead).curvature),corner=Math.min(350/3.6,corneringSpeed(bend,CIRCUIT_STEERING_CURVATURE));
  speed=Math.min(speed,Math.sqrt(corner*corner+2*22*Math.max(0,ahead-12)));
 }
 speedCache.set(key,speed);return speed;
}
/** Outside on entry/exit, inside at an apex, with safe wing/rail clearance. */
const idealCache=new Map<number,number>();
function idealAt(distance:number){
 const key=Math.floor(mod(distance,CIRCUIT_LENGTH)/2);const cached=idealCache.get(key);if(cached!==undefined)return cached;
 const here=circuitFrame(key*2).curvature,before=circuitFrame(key*2-75).curvature,after=circuitFrame(key*2+75).curvature;
 const peak=Math.max(Math.abs(here),Math.abs(before),Math.abs(after),1e-5);
 const sign=Math.sign(Math.abs(here)>.0003?here:Math.abs(before)>Math.abs(after)?before:after);
 const value=sign*4.8*(2*Math.abs(here)/peak-1)*Math.min(1,peak*180);idealCache.set(key,value);return value;
}
export function circuitTrafficOffset(distance:number){
 // Smooth the entry/apex/exit corridor, including across the lap seam.
 let sum=0,weight=0;
 for(let i=-4;i<=4;i++){const w=5-Math.abs(i);sum+=idealAt(distance+i*8)*w;weight+=w;}
 return sum/weight;
}

/** Course-aware equivalents; legacy Neon Ring exports above stay unchanged. */
export const coursePoint=(course:RoadCourse,s:number,offset=0,height=0)=>pointOnRoad(course.sample(s),offset,height);
export function circuitGripYaw(requested:number,speed:number,bank=0){
 if(speed<=0)return 0;
 const cosine=Math.max(.5,Math.cos(bank)),gravity=9.81*Math.sin(bank);
 return Math.max((-18-gravity)/cosine/speed,Math.min((18-gravity)/cosine/speed,requested));
}
export function bankedCornerSpeed(curvature:number,bank=0){
 const ordinary=corneringSpeed(curvature,CIRCUIT_STEERING_CURVATURE);
 if(Math.abs(bank)<1e-8)return ordinary;
 const grip=(18-Math.sign(curvature)*9.81*Math.sin(bank))/Math.cos(bank);
 const gain=Math.abs(curvature)/(CIRCUIT_STEERING_CURVATURE*.9);
 const steering=gain<=1?Infinity:180/3.6*Math.max(0,1-Math.sqrt((gain-1)/4));
 return Math.min(steering,Math.sqrt(Math.max(0,grip)*.9/Math.max(1e-10,Math.abs(curvature))));
}
export function courseTargetSpeed(distance:number,course:RoadCourse=NEON_CIRCUIT){
 if(course===NEON_CIRCUIT)return circuitTargetSpeed(distance);
 let speed=350/3.6;
 for(let ahead=0;ahead<=240;ahead+=10){const p=course.sample(distance+ahead),corner=bankedCornerSpeed(p.curvature,p.bank);speed=Math.min(speed,Math.sqrt(corner*corner+44*Math.max(0,ahead-12)));}
 return speed;
}
