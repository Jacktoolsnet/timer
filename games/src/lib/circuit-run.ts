import {vehicleProfile,contactWidth,contactLength,type VehicleId} from './race-vehicle.ts';
import {createDraft,prepareDraft,cancelDraft,DRAFT_TOP_SPEED,type Draft} from './race-draft.ts';
import {crashDamage,speedLimit,type DamageState} from './race-damage.ts';
import type {RoadCourse} from './road-frame.ts';
import {playerDrive,type PlayerGear} from './player-drive.ts';
import {planCircuitTraffic,type CircuitAiState} from './circuit-ai.ts';
import {NEON_CIRCUIT} from './circuit-course.ts';
import {FIXED_STEP,type Controls} from './race-engine.ts';
import {moveCircuitCar,circuitContact} from './circuit-motion.ts';
import {emptyGForces,stepGForces} from './race-g-forces.ts';
import {stepTrafficBrake,type TrafficBrake} from './traffic-brakes.ts';
export const CIRCUIT_LAPS=3,CIRCUIT_GRID_POSITION=6;
export type CircuitCar=PlayerGear&DamageState&{vehicleId?:VehicleId;draft?:Draft;courseId?:string;railContact?:number;ai?:CircuitAiState;id:number;distance:number;offset:number;speed:number;heading:number;steering:number;gForces:ReturnType<typeof emptyGForces>;brake?:TrafficBrake;finishTime:number|null;lapTimes:number[];lapStarted:number;gates:number;completed:number;target:number};
function car(id:number,slot:number,course:RoadCourse):CircuitCar{
 const distance=-Math.floor(slot/2)*11-(slot%2)*2,offset=slot%2?3:-3;
 return {draft:createDraft(),courseId:course.id,damage:0,id,distance,offset,speed:0,heading:course.sample(distance).heading,steering:0,gForces:emptyGForces(),finishTime:null,lapTimes:[],lapStarted:0,gates:0,completed:0,target:offset};
}
export function createCircuitRun(course:RoadCourse=NEON_CIRCUIT,laps=course.id==='jacktools-speedway'?6:CIRCUIT_LAPS){
 const cars=Array.from({length:8},(_,slot)=>car(slot===5?0:slot<5?slot+1:slot,slot,course));
 return {course,laps,phase:'countdown' as 'countdown'|'racing'|'finished',countdown:3,elapsed:0,player:cars[5],cars,collisions:0,contact:new Set<number>(),impact:0,rail:0,lapEvents:0};
}
export type CircuitRun=ReturnType<typeof createCircuitRun>;
export function resumeCircuitRun(run:CircuitRun){if(run.phase==='finished')return false;run.phase='countdown';run.countdown=3;return true;}
export function circuitStandings(run:CircuitRun){return [...run.cars].sort((a,b)=>{
 if(a.finishTime!==null||b.finishTime!==null)return a.finishTime===null?1:b.finishTime===null?-1:a.finishTime-b.finishTime||a.id-b.id;
 return b.distance-a.distance||a.id-b.id;
});}
export const circuitPosition=(run:CircuitRun)=>circuitStandings(run).findIndex(c=>c.id===0)+1;
export function circuitGap(run:CircuitRun){const order=circuitStandings(run),index=order.findIndex(c=>c.id===0);return index>0?Math.max(0,order[index-1].distance-run.player.distance):0;}
function angleDistance(distance:number,length:number){return ((distance+length/2)%length+length)%length-length/2;}
/** Ordered quarter-lap gates prevent start-line farming and lap skips. */
function lapProgress(run:CircuitRun,c:CircuitCar,oldDistance:number,dt:number){
 if(c.finishTime!==null)return;
 const quarter=run.course.length/4;
 if(oldDistance>(c.gates+1)*quarter)return;
 while(c.distance>=(c.gates+1)*quarter&&c.gates<run.laps*4){
  c.gates++;
  if(c.gates%4===0){
   const line=c.gates*quarter,fraction=Math.max(0,Math.min(1,(line-oldDistance)/Math.max(1e-10,c.distance-oldDistance))),time=run.elapsed-dt+dt*fraction;
   c.lapTimes.push(time-c.lapStarted);c.lapStarted=time;c.completed++;
   if(c.id===0)run.lapEvents++;
   if(c.completed===run.laps){c.finishTime=time;c.distance=line;break;}
  }
 }
}
export function stepCircuitRun(run:CircuitRun,input:Controls,dt:number){
 if(run.phase==='finished'||!Number.isFinite(dt)||dt<=0)return;
 let remaining=Math.min(1,dt);
 if(run.phase==='countdown'){
  const used=Math.min(remaining,run.countdown);run.countdown-=used;remaining-=used;
  if(run.countdown<=1e-8){run.countdown=0;run.phase='racing';}else return;
 }
 while(remaining>1e-8&&run.phase==='racing'){
  const slice=Math.min(FIXED_STEP,remaining);remaining-=slice;stepCircuitCars(run,input,slice);
  if(run.player.finishTime!==null)run.phase='finished';
 }
}

/** Keep actual AI physics and timing alive behind the results overlay. The
 * player and every classified finisher are immutable and no longer obstacles.
 * Normal pause/countdown stepping deliberately cannot enter this phase. */
export function stepCircuitFinishers(run:CircuitRun,dt:number){
 if(run.phase!=='finished'||!Number.isFinite(dt)||dt<=0)return;
 let remaining=Math.min(1,dt);
 while(remaining>1e-8&&run.cars.some(c=>c.finishTime===null)){
  const slice=Math.min(FIXED_STEP,remaining);remaining-=slice;stepCircuitCars(run,{gas:false,brake:false,left:false,right:false},slice);
 }
}
function stepCircuitCars(run:CircuitRun,input:Controls,slice:number){
 const cars=run.cars.filter(c=>c.finishTime===null),playerRacing=run.player.finishTime===null;
 run.elapsed+=slice;if(playerRacing)run.impact=Math.max(0,run.impact-slice*2);
 const old=cars.map(c=>({distance:c.distance,offset:c.offset,speed:c.speed,heading:c.heading,reversing:c.reversing}));
 const trafficInputs=planCircuitTraffic(run,slice);
 const driving=new Map(cars.map(c=>[c.id,c.id===0?playerDrive(c,c.speed,input,slice):trafficInputs.get(c.id)!]));
 // Prepare all wakes from one snapshot before moving anyone. AI and player use
 // the identical envelope, independent of array order or grid position.
 for(const c of cars){const control=driving.get(c.id)!;c.draft??=createDraft();prepareDraft(c,c.draft,cars,slice,control.throttle??Number(control.gas),control.braking??Number(control.brake),!!c.railContact||!!control.reverse,run.course.length);}
 cars.forEach(c=>moveCircuitCar(c,driving.get(c.id)!,slice));
 const velocity=cars.map((c,i)=>({x:(c.offset-old[i].offset)/slice,z:(c.distance-old[i].distance)/slice}));
 const touching=new Set<number>();
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
  const a=cars[i],b=cars[j];
  const before=angleDistance(old[i].distance-old[j].distance,run.course.length),after=before+(a.distance-old[i].distance)-(b.distance-old[j].distance);
  const hit=circuitContact(old[i].offset-old[j].offset,before,a.offset-b.offset,after,contactWidth(a.vehicleId,b.vehicleId),contactLength(a.vehicleId,b.vehicleId));if(!hit)continue;
  if((a.id===0||b.id===0)&&!run.contact.has(a.id===0?b.id:a.id)){
   const relative=hit.axis==='x'?velocity[i].x-velocity[j].x:velocity[i].z-velocity[j].z;
   crashDamage(run.player,Math.max(0,-hit.side*relative));
  }
  if(hit.axis==='z'){
   const rear=after<0?a:b,front=after<0?b:a,behind=after<0?i:j;
   if(front.reversing){
    const index=front===a?i:j;front.distance=old[index].distance+(front.distance-old[index].distance)*hit.time;front.speed=0;
   }
   rear.distance=old[behind].distance+(rear===a?a.distance-old[i].distance:b.distance-old[j].distance)*hit.time;
   rear.speed=Math.min(rear.speed,Math.max(0,front.speed-4));
  }else{
   a.offset=old[i].offset+(a.offset-old[i].offset)*hit.time;b.offset=old[j].offset+(b.offset-old[j].offset)*hit.time;
   a.speed*=.96;b.speed*=.96;
  }
  for(const c of [a,b]){if(c.draft)cancelDraft(c.draft);c.speed=Math.min(c.speed,speedLimit(c));}
  if(a.id===0||b.id===0){const id=a.id===0?b.id:a.id;touching.add(id);if(!run.contact.has(id)){run.collisions++;run.impact=1;}}
 }
 if(playerRacing){
  run.player.speed=Math.min(run.player.speed,speedLimit(run.player,DRAFT_TOP_SPEED));
  run.contact=touching;run.rail=Math.abs(run.player.offset)>=10-vehicleProfile(run.player.vehicleId).width/2-1e-6?Math.sign(run.player.offset):0;
 }
 cars.forEach((c,i)=>{
  c.gForces=stepGForces(c.gForces,old[i].speed*(old[i].reversing?-1:1),old[i].heading,c.speed*(c.reversing?-1:1),c.heading,slice);
  c.brake=stepTrafficBrake(old[i].speed,c.speed,slice,c.brake);lapProgress(run,c,old[i].distance,slice);
 });
}
