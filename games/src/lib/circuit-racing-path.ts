import {NEON_CIRCUIT,coursePoint,courseTargetSpeed,bankedCornerSpeed} from './circuit-course.ts';
import type {RoadCourse} from './road-frame.ts';
export const CIRCUIT_LINE_LIMIT=5.5;
function createPath(course:RoadCourse){
 const CIRCUIT_LENGTH=course.length,circuitFrame=course.sample;
 const circuitPoint=(s:number,o=0,h=0)=>coursePoint(course,s,o,h);
 const circuitTargetSpeed=(s:number)=>courseTargetSpeed(s,course);

const COUNT=Math.ceil(CIRCUIT_LENGTH/12),STEP=CIRCUIT_LENGTH/COUNT;
const wrap=(n:number)=>((n%COUNT)+COUNT)%COUNT;
let offsets:Float64Array|undefined;
/** Periodic, bounded minimum-curvature path. Optimise the whole loop together,
 * including S-bends and the lap seam, rather than changing sides at curvature
 * thresholds. The road and race rules stay unchanged. */
function path(){
 if(offsets)return offsets;
 const frames=Array.from({length:COUNT},(_,i)=>circuitFrame(i*STEP));
 const x=Float64Array.from(frames,p=>p.x),z=Float64Array.from(frames,p=>p.z),values=new Float64Array(COUNT);
 const nx=Float64Array.from(frames,p=>Math.cos(p.heading)),nz=Float64Array.from(frames,p=>-Math.sin(p.heading));
 const set=(i:number,value:number)=>{values[i]=value;x[i]=frames[i].x+nx[i]*value;z[i]=frames[i].z+nz[i]*value;};
 const cost=(i:number)=>{
  const a=wrap(i-1),c=wrap(i+1),ax=x[i]-x[a],az=z[i]-z[a],bx=x[c]-x[i],bz=z[c]-z[i];
  const aa=ax*ax+az*az,bb=bx*bx+bz*bz,cc=(ax+bx)**2+(az+bz)**2,cross=ax*bz-az*bx;
  // Integral of squared geometric curvature, with actual line segment lengths.
  return 2*cross*cross*(Math.sqrt(aa)+Math.sqrt(bb))/Math.max(1e-9,aa*bb*cc);
 };
 const local=(i:number)=>cost(wrap(i-1))+cost(i)+cost(wrap(i+1))+1e-7*values[i]*values[i];
 for(let pass=0;pass<1000;pass++)for(let j=0;j<COUNT;j++){
  const i=pass%2?COUNT-1-j:j,old=values[i],epsilon=.08,base=local(i);
  set(i,old+epsilon);const plus=local(i);set(i,old-epsilon);const minus=local(i);set(i,old);
  const gradient=(plus-minus)/(2*epsilon),hessian=(plus+minus-2*base)/(epsilon*epsilon);
  let delta=Math.max(-.6,Math.min(.6,-gradient/Math.max(1e-8,hessian)));
  for(let trial=0;trial<5;trial++){
   const candidate=Math.max(-CIRCUIT_LINE_LIMIT,Math.min(CIRCUIT_LINE_LIMIT,old+delta));set(i,candidate);
   if(local(i)<=base)break;set(i,old);delta*=.5;
  }
 }
 offsets=values;return offsets;
}
function circuitIdealOffset(distance:number){
 const values=path(),q=distance/STEP,i=Math.floor(q),t=q-i;
 // Periodic cubic B-spline: C² smooth and a convex combination of safe offsets.
 return ((1-t)**3*values[wrap(i-1)]+(3*t**3-6*t*t+4)*values[wrap(i)]+(-3*t**3+3*t*t+3*t+1)*values[wrap(i+1)]+t**3*values[wrap(i+2)])/6;
}
const circuitRacingPoint=(distance:number)=>circuitPoint(distance,circuitIdealOffset(distance),.09);
function circuitLineCurvature(distance:number){
 const a=circuitRacingPoint(distance-2),b=circuitRacingPoint(distance),c=circuitRacingPoint(distance+2);
 const ax=b.x-a.x,az=b.z-a.z,bx=c.x-b.x,bz=c.z-b.z;
 return 2*(ax*bz-az*bx)/Math.max(1e-9,Math.hypot(ax,az)*Math.hypot(bx,bz)*Math.hypot(c.x-a.x,c.z-a.z));
}
const targets=new Map<number,number>(),curves=new Map<number,number>();
function bendEnvelope(distance:number){
 let max=0;
 for(let i=0;i<=10;i++){
  const s=Math.floor(((distance+i)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH);
  let curve=curves.get(s);if(curve===undefined){curve=Math.abs(circuitLineCurvature(s));curves.set(s,curve);}
  max=Math.max(max,curve);
 }
 return max;
}
function circuitLineTargetSpeed(distance:number){
 const key=Math.floor(((distance%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH)/5),cached=targets.get(key);if(cached!==undefined)return cached;
 let speed=circuitTargetSpeed(key*5);
 for(let ahead=0;ahead<=240;ahead+=10){const corner=bankedCornerSpeed((course.sample(key*5+ahead).bank>0?-1:1)*bendEnvelope(key*5+ahead),course.sample(key*5+ahead).bank);speed=Math.min(speed,Math.sqrt(corner*corner+2*22*Math.max(0,ahead-12)));}
 targets.set(key,speed);return speed;
}

 return {circuitIdealOffset,circuitRacingPoint,circuitLineCurvature,circuitLineTargetSpeed};
}
const paths=new WeakMap<RoadCourse,ReturnType<typeof createPath>>();
function pathFor(course:RoadCourse){let p=paths.get(course);if(!p){p=createPath(course);paths.set(course,p);}return p;}
export const circuitIdealOffset=(s:number,course=NEON_CIRCUIT)=>pathFor(course).circuitIdealOffset(s);
export const circuitRacingPoint=(s:number,course=NEON_CIRCUIT)=>pathFor(course).circuitRacingPoint(s);
export const circuitLineCurvature=(s:number,course=NEON_CIRCUIT)=>pathFor(course).circuitLineCurvature(s);
export const circuitLineTargetSpeed=(s:number,course=NEON_CIRCUIT)=>pathFor(course).circuitLineTargetSpeed(s);
