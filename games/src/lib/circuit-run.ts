import {circuitFrame,circuitTargetSpeed,circuitTrafficOffset,angleDifference,CIRCUIT_LENGTH,NEON_CIRCUIT,CIRCUIT_STEERING_CURVATURE} from './circuit-course.ts';
import {MAX_SPEED,BRAKE_DECELERATION,COAST_DECELERATION,FIXED_STEP,PLAYER_LIMIT,CAR_WIDTH,sweepCar,type Controls} from './race-engine.ts';
import {gripLimitedYaw,steeringGain} from './race-handling.ts';
import {emptyGForces,stepGForces} from './race-g-forces.ts';
import {stepTrafficBrake,type TrafficBrake} from './traffic-brakes.ts';
export const CIRCUIT_LAPS=3,CIRCUIT_GRID_POSITION=6;
export type CircuitCar={id:number;distance:number;offset:number;speed:number;heading:number;steering:number;gForces:ReturnType<typeof emptyGForces>;brake?:TrafficBrake;finishTime:number|null;lapTimes:number[];lapStarted:number;gates:number;completed:number;target:number};
function car(id:number,slot:number):CircuitCar{
 const distance=-Math.floor(slot/2)*11-(slot%2)*2,offset=slot%2?3:-3;
 return {id,distance,offset,speed:0,heading:circuitFrame(distance).heading,steering:0,gForces:emptyGForces(),finishTime:null,lapTimes:[],lapStarted:0,gates:0,completed:0,target:offset};
}
export function createCircuitRun(){
 const cars=Array.from({length:8},(_,slot)=>car(slot===5?0:slot<5?slot+1:slot,slot));
 return {course:NEON_CIRCUIT,phase:'countdown' as 'countdown'|'racing'|'finished',countdown:3,elapsed:0,player:cars[5],cars,collisions:0,contact:new Set<number>(),impact:0,rail:0,lapEvents:0};
}
export type CircuitRun=ReturnType<typeof createCircuitRun>;
export function resumeCircuitRun(run:CircuitRun){if(run.phase==='finished')return false;run.phase='countdown';run.countdown=3;return true;}
export function circuitStandings(run:CircuitRun){return [...run.cars].sort((a,b)=>{
 if(a.finishTime!==null||b.finishTime!==null)return a.finishTime===null?1:b.finishTime===null?-1:a.finishTime-b.finishTime||a.id-b.id;
 return b.distance-a.distance||a.id-b.id;
});}
export const circuitPosition=(run:CircuitRun)=>circuitStandings(run).findIndex(c=>c.id===0)+1;
export function circuitGap(run:CircuitRun){const order=circuitStandings(run),index=order.findIndex(c=>c.id===0);return index>0?Math.max(0,order[index-1].distance-run.player.distance):0;}
function aiInput(run:CircuitRun,c:CircuitCar):Controls{
 const frame=circuitFrame(c.distance),pace=circuitTargetSpeed(c.distance)*( .85+(c.id%5)*.025+.015*Math.sin(run.elapsed*.31+c.id));
 const ahead=run.cars.filter(other=>other!==c&&other.finishTime===null).map(other=>({car:other,gap:((other.distance-c.distance)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH})).filter(other=>other.gap>0&&other.gap<40).sort((a,b)=>a.gap-b.gap)[0];
 const ideal=circuitTrafficOffset(c.distance);
 let target=ideal;
 if(ahead&&Math.abs(ahead.car.offset-c.offset)<CAR_WIDTH+1){
  const options=[-5.5,0,5.5].filter(offset=>!run.cars.some(other=>other!==c&&Math.abs(angleDistance(other.distance-c.distance))<20&&Math.abs(other.offset-offset)<CAR_WIDTH+.6));
  if(options.length)target=options.sort((a,b)=>Math.abs(a-c.offset)-Math.abs(b-c.offset))[0];
  else return {...emptyInput(),brake:c.speed>Math.max(0,ahead.car.speed-3),gas:c.speed<Math.min(pace,ahead.car.speed-3),steer:steerTo(c,frame.heading,target)};
 }
 c.target=target;
 return {...emptyInput(),steer:steerTo(c,frame.heading,target),gas:c.speed<pace,brake:c.speed>pace+1};
}
function angleDistance(distance:number){return ((distance+CIRCUIT_LENGTH/2)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH-CIRCUIT_LENGTH/2;}
function emptyInput():Controls{return {gas:false,brake:false,left:false,right:false};}
function steerTo(c:CircuitCar,heading:number,offset:number){
 const preview=circuitFrame(c.distance+25).heading;
 const desired=heading+angleDifference(preview,heading)+Math.atan2((offset-c.offset)*1.1,Math.max(12,c.speed));
 return Math.max(-1,Math.min(1,angleDifference(desired,c.heading)*3.5/(Math.max(3,c.speed)*CIRCUIT_STEERING_CURVATURE*steeringGain(c.speed))));
}
function move(c:CircuitCar,input:Controls,dt:number){
 const finite=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
 const gas=finite(input.throttle??Number(input.gas)),brake=finite(input.braking??Number(input.brake));
 const requested=input.steer??(Number(input.right)-Number(input.left));
 const target=Number.isFinite(requested)?Math.max(-1,Math.min(1,requested)):0;
 c.steering+=(target-c.steering)*(1-Math.exp(-dt*11));
 c.speed=Math.max(0,Math.min(MAX_SPEED,c.speed+(brake?-BRAKE_DECELERATION*brake:gas?15.4*gas:input.holdSpeed?0:-COAST_DECELERATION)*dt));
 const frame=circuitFrame(c.distance),yaw=gripLimitedYaw(c.steering*c.speed*CIRCUIT_STEERING_CURVATURE*steeringGain(c.speed),c.speed);
 c.heading+=yaw*dt;const error=angleDifference(c.heading,frame.heading);
 const progress=Math.max(0,c.speed*Math.cos(error))/Math.max(.4,1-frame.curvature*c.offset);
 c.distance+=progress*dt;c.offset+=c.speed*Math.sin(error)*dt;
 if(Math.abs(c.offset)>PLAYER_LIMIT){
  const side=Math.sign(c.offset);c.offset=side*PLAYER_LIMIT;c.speed=Math.min(c.speed*.9,MAX_SPEED*.45);
  const tangent=circuitFrame(c.distance).heading;if(angleDifference(c.heading,tangent)*side>0)c.heading+=angleDifference(tangent,c.heading);
 }
}
/** Ordered quarter-lap gates prevent start-line farming and lap skips. */
function lapProgress(run:CircuitRun,c:CircuitCar,oldDistance:number,dt:number){
 if(c.finishTime!==null)return;
 const quarter=CIRCUIT_LENGTH/4;
 if(oldDistance>(c.gates+1)*quarter)return;
 while(c.distance>=(c.gates+1)*quarter&&c.gates<CIRCUIT_LAPS*4){
  c.gates++;
  if(c.gates%4===0){
   const line=c.gates*quarter,fraction=Math.max(0,Math.min(1,(line-oldDistance)/Math.max(1e-10,c.distance-oldDistance))),time=run.elapsed-dt+dt*fraction;
   c.lapTimes.push(time-c.lapStarted);c.lapStarted=time;c.completed++;
   if(c.id===0)run.lapEvents++;
   if(c.completed===CIRCUIT_LAPS){c.finishTime=time;c.distance=line;break;}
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
  const slice=Math.min(FIXED_STEP,remaining);remaining-=slice;run.elapsed+=slice;run.impact=Math.max(0,run.impact-slice*2);
  const old=run.cars.map(c=>({distance:c.distance,offset:c.offset,speed:c.speed,heading:c.heading}));
  run.cars.forEach(c=>move(c,c.id===0?input:aiInput(run,c),slice));
  const touching=new Set<number>();
  for(let i=0;i<run.cars.length;i++)for(let j=i+1;j<run.cars.length;j++){
   const a=run.cars[i],b=run.cars[j];
   const before=angleDistance(old[i].distance-old[j].distance),after=before+(a.distance-old[i].distance)-(b.distance-old[j].distance);
   const hit=sweepCar(old[i].offset-old[j].offset,before,a.offset-b.offset,after);if(!hit)continue;
   if(hit.axis==='z'){
    const rear=after<0?a:b,front=after<0?b:a,behind=after<0?i:j;
    rear.distance=old[behind].distance+(rear===a?a.distance-old[i].distance:b.distance-old[j].distance)*hit.time;
    rear.speed=Math.min(rear.speed,Math.max(0,front.speed-4));
   }else{
    a.offset=old[i].offset+(a.offset-old[i].offset)*hit.time;b.offset=old[j].offset+(b.offset-old[j].offset)*hit.time;
    a.speed*=.96;b.speed*=.96;
   }
   if(a.id===0||b.id===0){const id=a.id===0?b.id:a.id;touching.add(id);if(!run.contact.has(id)){run.collisions++;run.impact=1;}}
  }
  run.contact=touching;run.rail=Math.abs(run.player.offset)>=PLAYER_LIMIT-1e-6?Math.sign(run.player.offset):0;
  run.cars.forEach((c,i)=>{
   c.gForces=stepGForces(c.gForces,old[i].speed,old[i].heading,c.speed,c.heading,slice);
   c.brake=stepTrafficBrake(old[i].speed,c.speed,slice,c.brake);lapProgress(run,c,old[i].distance,slice);
  });
  if(run.player.finishTime!==null)run.phase='finished';
 }
}
