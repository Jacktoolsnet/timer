import {carCourse} from './circuit-car-course.ts';
import {circuitContact,circuitForward,moveCircuitCar,steerCircuitCar,type CircuitDrive} from './circuit-motion.ts';
import {PLAYER_LIMIT} from './race-engine.ts';
import type {CircuitCar} from './circuit-run.ts';
export type CircuitRecovery={started:number;origin:number;backed:number;lastDistance:number;backUntil?:number};
type Point={distance:number;offset:number};
export type RecoveryPath=Point[];
const STEP=1/30,STEPS=120;
const wrap=(s:number,CIRCUIT_LENGTH:number)=>((s+CIRCUIT_LENGTH/2)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH-CIRCUIT_LENGTH/2;
export function recoveryDrive(car:CircuitCar,goal:number,reverse:boolean,speed=reverse?3:5):CircuitDrive{
 const braking=car.speed>speed+.02?Math.min(1,(car.speed-speed)*5/48+.08):0;
 return {left:false,right:false,gas:braking===0&&car.speed<speed-.02,
  throttle:braking?0:Math.max(0,Math.min(1,(speed-car.speed)*2/15.4)),brake:braking>0,braking,
  holdSpeed:true,reverse,steer:steerCircuitCar(car,goal,reverse)};
}
/** Crawl with normal steering, grip, braking and solid-car physics. Nearby
 * stopped cars are NOT assumed to magically reach their desired lane. Plans
 * already chosen this frame are sampled so a queue can peel away in order. */
export function planCircuitRecovery(car:CircuitCar,cars:CircuitCar[],state:CircuitRecovery,paths:Map<number,RecoveryPath>){
 const remaining=Math.max(0,18-state.backed);
 const neighbors=cars.filter(other=>other!==car).map(other=>{
  const known=paths.get(other.id);if(known)return known;
  const frame=carCourse(other).sample(other.distance),progress=circuitForward(other);
  const drift=(other.reversing?-1:1)*other.speed*Math.sin(other.heading-frame.heading);
  const predicted=Array.from({length:STEPS+1},(_,i)=>{const t=i*STEP;return {
   distance:other.distance+progress*t,
   offset:Math.max(-PLAYER_LIMIT,Math.min(PLAYER_LIMIT,other.offset+drift*Math.min(.8,t)))
  };});
  paths.set(other.id,predicted);return predicted;
 });
 function path(goal:number,reverse:boolean,speed?:number,until?:number){
  const copy={...car,draft:car.draft?{...car.draft}:undefined},points:RecoveryPath=[{distance:car.distance,offset:car.offset}];let safe=true;
  for(let i=1;i<=STEPS;i++){
   const previous={distance:copy.distance,offset:copy.offset};
   moveCircuitCar(copy,recoveryDrive(copy,goal,reverse,until===undefined?speed:Math.min(3,Math.sqrt(Math.max(0,copy.distance-until)*4))),STEP);
   for(const other of neighbors){
    const before=other[i-1],after=other[i];
    const gap=wrap(previous.distance-before.distance,carCourse(car).length);
    const nextGap=gap+(copy.distance-previous.distance)-(after.distance-before.distance);
    if(circuitContact(previous.offset-before.offset,gap,copy.offset-after.offset,nextGap)){safe=false;break;}
   }
   points.push({distance:copy.distance,offset:copy.offset});
   if(!safe){while(points.length<=STEPS)points.push({...points.at(-1)!});break;}
  }
  return {safe,points,goal,reverse};
 }
 const side=Math.sign(car.offset)||1;
 // Prefer clearing the rail toward the centre; straight crawling is a final
 // forward alternative, not a reason to stay glued to the barrier.
 const goals=[0,side*3,-side*3,side*5.8,-side*5.8,car.offset];
 // Finish making room before switching direction again; otherwise two
 // blocked cars can oscillate between forward and reverse without escaping.
 for(const goal of state.backUntil!==undefined&&car.distance>state.backUntil+.3?[]:goals){
  const leaving=path(goal,false);
  if(leaving.safe&&leaving.points.at(-1)!.distance>car.distance+2)return {...leaving,backUntil:undefined,input:recoveryDrive(car,goal,false)};
 }
 // If the nose is boxed in, first check behind and gently make turning room.
 // Reverse distance is limited for this attempt; never blindly back into traffic.
 if(remaining>.5){
  const backUntil=state.backUntil!==undefined&&car.distance>state.backUntil+.3?state.backUntil:car.distance-Math.min(8,remaining-.25);
  const speed=Math.min(3,Math.sqrt(Math.max(0,car.distance-backUntil)*4));
  const backing=path(car.offset,true,speed,backUntil);
  if(backing.safe)return {...backing,backUntil,input:recoveryDrive(car,backing.goal,true,speed)};
 }
 const waiting=path(car.offset,Boolean(car.reversing),0);
 return {...waiting,backUntil:state.backUntil,input:recoveryDrive(car,car.offset,Boolean(car.reversing),0)};
}
