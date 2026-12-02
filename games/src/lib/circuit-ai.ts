import {draftLimit} from './race-draft.ts';
import {carCourse} from './circuit-car-course.ts';
import {circuitRacePace,steerCircuitRaceLine} from './circuit-race-pace.ts';
import {circuitIdealOffset} from './circuit-racing-path.ts';
import {angleDifference} from './circuit-course.ts';
import {CAR_GAP,CAR_WIDTH,PLAYER_LIMIT} from './race-engine.ts';
import {circuitForward as forward,steerCircuitCar as steerTo,type CircuitDrive} from './circuit-motion.ts';
import {planCircuitRecovery,type CircuitRecovery,type RecoveryPath} from './circuit-recovery.ts';
import type {CircuitRun,CircuitCar} from './circuit-run.ts';
export type CircuitAiState={gridOffset:number;goal:number;target:number;commitUntil:number;mode:'grid'|'follow'|'pass'|'yield'|'recover';stalledFor?:number;recovery?:CircuitRecovery};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const wrap=(distance:number,CIRCUIT_LENGTH:number)=>((distance+CIRCUIT_LENGTH/2)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH-CIRCUIT_LENGTH/2;
const smooth=(t:number)=>{t=clamp(t,0,1);return t*t*(3-2*t);};
type Neighbor={car:CircuitCar;gap:number;forward:number;lateral:number};
function lateralAt(car:CircuitCar,goal:number,time:number){
 if(car.id===0){const drift=car.speed*Math.sin(angleDifference(car.heading,carCourse(car).sample(car.distance).heading));return clamp(car.offset+drift*Math.min(time,.8),-PLAYER_LIMIT,PLAYER_LIMIT);}
 const duration=Math.max(1.7,Math.abs(goal-car.offset)/1.6+1);
 return car.offset+(goal-car.offset)*smooth(time/duration);
}
/** Plan from a single pre-movement snapshot. Front cars reserve their swept
 * corridors first; followers check those plans before choosing a passing lane. */
export function planCircuitTraffic(run:CircuitRun,dt:number){
 const inputs=new Map<number,CircuitDrive>(),reservations=new Map<number,number>(),plans:{car:CircuitCar;state:CircuitAiState}[]=[];
 const recoveryPaths=new Map<number,RecoveryPath>();
 const cars=run.cars.filter(c=>c.finishTime===null);
 const speeds=new Map(cars.map(c=>[c.id,forward(c)]));
 const order=cars.filter(c=>c.id!==0).sort((a,b)=>b.distance-a.distance||Math.abs(a.offset)-Math.abs(b.offset)||a.id-b.id);
 for(const car of order){
  const previous:CircuitAiState=car.ai??{gridOffset:car.offset,goal:car.offset,target:car.offset,commitUntil:0,mode:'grid' as const};
  const neighbors:Neighbor[]=cars.filter(other=>other!==car).map(other=>({car:other,gap:wrap(other.distance-car.distance,run.course.length),forward:speeds.get(other.id)!,lateral:other.offset-car.offset}));
  const stalledFor=(forward(car)<1.5||Math.abs(car.offset)>6.8&&car.speed<9)?(previous.stalledFor??0)+dt:0;
  let recovery=previous.recovery;
  if(recovery){
   recovery={...recovery,backed:recovery.backed+Math.max(0,recovery.lastDistance-car.distance),lastDistance:car.distance};
   if(car.distance-recovery.origin>18&&Math.abs(car.offset)<6.5&&!car.reversing)recovery=undefined;
  }else if(run.elapsed>8&&stalledFor>2.5){recovery={started:run.elapsed,origin:car.distance,backed:0,lastDistance:car.distance};}
  if(recovery){
   const plan=planCircuitRecovery(car,cars,recovery,recoveryPaths);
   recovery={...recovery,backUntil:plan.backUntil};
   const state:CircuitAiState={...previous,goal:plan.goal,target:plan.goal,commitUntil:0,mode:'recover',stalledFor,recovery};
   inputs.set(car.id,plan.input);reservations.set(car.id,plan.goal);recoveryPaths.set(car.id,plan.points);plans.push({car,state});continue;
  }
  const clearLine=run.elapsed>=6.8&&!neighbors.some(n=>Math.abs(n.gap)<60);
  const ideal=(run.course.id==='jacktools-speedway'?[-3.4,0,3.4][(car.id-1)%3]:circuitIdealOffset(car.distance+(clearLine?0:25),run.course)),onLine=clearLine&&Math.abs(car.offset-ideal)<1.5;
  const roadPace=circuitRacePace(car.distance,car.id,run.course.id==='jacktools-speedway'?false:onLine,run.course,car.offset);
  const pace=roadPace>=350/3.6-.01?draftLimit(car,car.draft):roadPace,velocity=speeds.get(car.id)!;
  const release=smooth((run.elapsed-2.8)/4),preferred=previous.gridOffset*(1-release)+ideal*release;
  const committed=run.elapsed<previous.commitUntil&&Math.abs(previous.goal-preferred)>1;
  const blocker=neighbors.filter(n=>n.gap>0&&n.gap<Math.max(45,velocity*6+25)&&
   (n.forward<velocity-3||(n.car.id===0&&n.forward<.5&&run.elapsed>2.8))&&Math.abs(n.lateral)<CAR_WIDTH+1.5).sort((a,b)=>a.gap-b.gap)[0];
  const escape=blocker?[-5.8,-3,3,5.8].filter(lane=>Math.abs(lane-blocker.car.offset)>CAR_WIDTH+1.5)
   .sort((a,b)=>Math.abs(a-car.offset)-Math.abs(b-car.offset))[0]:undefined;
  const desired=committed?previous.goal:escape??preferred;
  const predicted=blocker?Math.min(velocity,Math.max(0,blocker.forward+(blocker.gap-CAR_GAP-10)/3)):velocity;
  const safe=(goal:number)=>{
   for(const n of neighbors){
    if(Math.abs(n.gap)>Math.max(80,(velocity+n.forward)*4+20))continue;
    const otherGoal=reservations.get(n.car.id)??n.car.ai?.goal??n.car.offset;
    // Do not cut back across a car we are still passing. In particular a
    // stationary obstacle must be fully behind us before returning to the line.
    const side=car.offset-n.car.offset,destination=goal-n.car.offset;
    if(n.gap>-CAR_GAP-4&&n.gap<Math.max(30,velocity*4)&&n.forward<velocity+5&&
      Math.abs(side)>CAR_WIDTH+1&&(Math.abs(destination)<CAR_WIDTH+1||side*destination<0))return false;
    for(let time=0;time<=4;time+=.25){
     // Anticipate our following brake instead of rejecting every escape
     // route because constant-speed extrapolation would hit the lead car.
     const gap=n.gap+(n.forward-predicted)*time;
     if(Math.abs(gap)<CAR_GAP+.05+Math.min(1,time)*2.95&&Math.abs(lateralAt(car,goal,time)-lateralAt(n.car,otherGoal,time))<CAR_WIDTH+.05+Math.min(1,time)*.8)return false;
    }
   }
   return true;
  };
  const candidates=[desired,previous.goal,car.offset,-5.8,-3,0,3,5.8].filter((v,i,a)=>a.indexOf(v)===i&&Math.abs(v)<=6);
  const options=candidates.filter(safe);
  options.sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired)||Math.abs(a-previous.goal)-Math.abs(b-previous.goal)||((car.id%2)?a-b:b-a));
  const goal=options[0]??clamp(car.offset,-5.8,5.8);let limit=pace;
  // Independently brake for the CURRENT occupied corridor until the car has
  // actually moved clear. A safe destination is not permission to drive through
  // the obstacle while changing lanes. 20 m/s² + reaction margin < full brake 48.
  const sight=Math.max(80,velocity*2.5+CAR_GAP+20);
  for(const n of neighbors){
   if(n.gap<=0||n.gap>sight)continue;
   const otherGoal=reservations.get(n.car.id)??n.car.ai?.goal??n.car.offset;
   const intruding=Math.min(Math.abs(n.lateral),
    Math.abs(lateralAt(n.car,otherGoal,.5)-lateralAt(car,goal,.5)),
    Math.abs(lateralAt(n.car,otherGoal,1)-lateralAt(car,goal,1)))<CAR_WIDTH+1;
   if(!intruding)continue;
   // The compact grid can launch together; open the normal following
   // distance gradually, instead of making every second row brake at green.
   const spacing=n.gap-CAR_GAP-3-(2+Math.max(1,velocity*.5))*release;
   const safeSpeed=Math.min(Math.sqrt(n.forward*n.forward+2*20*Math.max(0,spacing)),Math.max(0,n.forward+spacing/1.5));
   limit=Math.min(limit,safeSpeed/Math.max(.4,car.speed>.1?velocity/car.speed:1));
   // If the leader is already stopped and too close to turn around physically,
   // wait rather than creep into its bodywork. Early detection permits passing.
   if(n.forward<.5&&n.gap<CAR_GAP+4)limit=0;
  }
  const followingLine=run.course.id!=='jacktools-speedway'&&clearLine&&release===1&&Math.abs(goal-ideal)<.1&&Math.abs(car.offset-ideal)<2;
  const targetRate=followingLine?6:3;
  const passing=Math.abs(goal-preferred)>1;
  const state:CircuitAiState={stalledFor,recovery,gridOffset:previous.gridOffset,goal,target:options.length?previous.target+clamp(goal-previous.target,-targetRate*dt,targetRate*dt):goal,
   commitUntil:passing?(Math.abs(goal-previous.goal)>.4?run.elapsed+2.2:previous.commitUntil):0,
   mode:limit<pace-1?'yield':passing?'pass':release<1?'grid':'follow'};
  reservations.set(car.id,goal);plans.push({car,state});
  const braking=car.speed>limit+.01?(limit===0?1:clamp((car.speed-limit)*5/48,.08,1)):0;
  inputs.set(car.id,{gas:braking===0&&(car.speed<limit-.01||limit>=350/3.6-.01),brake:braking>0,left:false,right:false,steer:followingLine?steerCircuitRaceLine(car,state.target):steerTo(car,state.target),braking,holdSpeed:true});
 }
 for(const {car,state} of plans){car.ai=state;car.target=state.target;}
 return inputs;
}
