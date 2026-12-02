import {vehicleProfile,contactWidth,contactLength,type VehicleId} from './race-vehicle.ts';
import {crashDamage,scrapeDamage,speedLimit,damageFraction,ABSOLUTE_TOP_SPEED,type DamageState} from './race-damage.ts';
import {playerDrive,PLAYER_REVERSE_SPEED,type PlayerGear} from './player-drive.ts';
import {stepTrafficBrake,type TrafficBrake} from './traffic-brakes.ts';
import {stepTrafficTactics,laneChangeSpeed,type TrafficTactics} from './traffic-tactics.ts';
import {createDraft,cancelDraft,prepareDraft,draftLimit,draftAcceleration,type Draft} from './race-draft.ts';
import {trafficPressure} from './race-director.ts';
import {roadAt,roadHeading,cornerSpeed,roadBank,endlessGripYaw} from './race-course.ts';
import {steeringGain,STEERING_CURVATURE} from './race-handling.ts';
export {steeringGain} from './race-handling.ts';
export {roadAt,roadHeading,roadBend} from './race-course.ts';
import {createTrafficDriver,stepTrafficDriver,type TrafficDriver} from './traffic-driver.ts';
import {boostState,activateBoost,advanceBoost,cancelBoost,type BoostState} from './boost-motion.ts';
export {BOOST_MULTIPLIER,BOOST_HOLD} from './boost-motion.ts';
import {boostPadsBetween,roadPadsBetween,crossesBoost,padContactAt,REPAIR_PAD_FRACTION} from './boost-layout.ts';
import {emptyGForces,stepGForces,type GForces} from './race-g-forces.ts';
/** Pure arcade simulation. Metres, seconds and radians. No rendering or audio dependencies. */
export const ROAD_HALF_WIDTH=10;
export const CAR_WIDTH=2.75; // Includes the slightly wider front-wing tips.
export const PLAYER_LIMIT=ROAD_HALF_WIDTH-CAR_WIDTH/2;
export const CAR_GAP=5.2;
export const MAX_SPEED=350/3.6; // Simulation uses m/s; HUD shows km/h.
export const COAST_DECELERATION=4; // m/s²: gentle lift-off, much weaker than the brake.
export const BRAKE_DECELERATION=48; // m/s²: about 24% stronger than the original 38.6.
export const FIXED_STEP=1/60;
export type Controls={gas:boolean;brake:boolean;left:boolean;right:boolean;steer?:number;throttle?:number;braking?:number;holdSpeed?:boolean};
export type Traffic={vehicleId?:VehicleId;draft?:Draft;motionSpeed?:number;brake?:TrafficBrake;id:number;distance:number;offset:number;target:number;speed:number;passed:boolean;contact:boolean;playerHit?:boolean;driver?:TrafficDriver;tactics?:TrafficTactics;boost?:BoostState&{speed:number;last:number}};
export type Race=PlayerGear&DamageState&{vehicleId?:VehicleId;padLast:number;timePadCount:number;repairPadCount:number;gForces:GForces;draft:Draft;distance:number;speed:number;offset:number;heading:number;steering:number;acceleration:number;impact:number;rail:-1|0|1;elapsed:number;overtakes:number;cooldown:number;feedback:'hit'|'rail'|'';traffic:Traffic[];seed:number;courseSeed:number;boostPhase:BoostState['boostPhase'];boostTime:number;boostBase:number;boostTarget:number;boostLast:number;boostCount:number};
export const emptyControls=():Controls=>({gas:false,brake:false,left:false,right:false});
function random(r:Race){r.seed=(Math.imul(1664525,r.seed)+1013904223)>>>0;return r.seed/4294967296;}
export function createRace(seed=8417):Race{
 const r:Race={padLast:-1,timePadCount:0,repairPadCount:0,damage:0,gForces:emptyGForces(),draft:createDraft(),distance:0,speed:0,offset:0,heading:roadHeading(0,seed),steering:0,acceleration:0,impact:0,rail:0,elapsed:0,overtakes:0,cooldown:0,feedback:'',traffic:[],seed:seed>>>0,courseSeed:seed>>>0,...boostState(),boostLast:-1,boostCount:0};
 for(let i=0;i<9;i++){
  const driver=createTrafficDriver(r.courseSeed,i);
  r.traffic.push({id:i,distance:85+i*65,offset:[-6,0,6][i%3],target:[-6,0,6][i%3],speed:driver.cruise,passed:false,contact:false,driver});
 }
 return r;
}
/** Segment against an expanded car box. Continuous contact prevents tunnelling and side swaps. */
export function sweepCar(x0:number,z0:number,x1:number,z1:number,width=CAR_WIDTH,length=CAR_GAP):{time:number;axis:'x'|'z';side:number}|null{
 const dx=x1-x0,dz=z1-z0;
 if(Math.abs(x0)<width-1e-8&&Math.abs(z0)<length-1e-8){
  const axis=width-Math.abs(x0)<length-Math.abs(z0)?'x':'z';
  return {time:0,axis,side:Math.sign(axis==='x'?x0:z0)||-1};
 }
 let enter=-Infinity,leave=Infinity,axis:'x'|'z'='z',side=-1;
 for(const [position,delta,extent,key] of [[x0,dx,width,'x'],[z0,dz,length,'z']] as const){
  if(Math.abs(delta)<1e-10){if(Math.abs(position)>=extent-1e-8)return null;continue;}
  let a=(-extent-position)/delta,b=(extent-position)/delta;
  if(a>b)[a,b]=[b,a];
  if(a>enter){enter=a;axis=key;side=delta>0?-1:1;}
  leave=Math.min(leave,b);
 }
 if(enter>leave||leave<0||enter< -1e-8||enter>1)return null;
 return {time:Math.max(0,enter),axis,side};
}
function impact(r:Race,kind:'rail'|'hit',amount:number){
 if(r.cooldown<=0){r.impact=Math.max(r.impact,amount);r.cooldown=.6;}
 r.feedback=kind;
}
function guardrail(r:Race,oldRail:number,dt:number){
 const limit=ROAD_HALF_WIDTH-vehicleProfile(r.vehicleId).width/2;
 const side=Math.sign(r.offset) as -1|1;
 if(Math.abs(r.offset)<limit-1e-6){r.rail=0;return;}
 if(Math.abs(r.offset)<=limit)return;
 r.offset=side*limit;
 if(r.speed>.1){
  const normalSpeed=Math.max(0,side*(r.reversing?-1:1)*r.speed*Math.sin(r.heading-roadHeading(r.distance,r.courseSeed)));
  if(r.rail!==side)crashDamage(r,normalSpeed);
  if(normalSpeed>.01)scrapeDamage(r,r.speed,dt);
  if(oldRail!==side){r.speed*=.72;impact(r,'rail',.6);}else r.feedback='rail';
  // Slide along a solid rail instead of clipping out of the track or bouncing across it.
  const tangent=roadHeading(r.distance,r.courseSeed);
  if((r.heading-tangent)*side*(r.reversing?-1:1)>0)r.heading=tangent;
 }
 r.speed=Math.min(r.speed,MAX_SPEED*.45);
 r.rail=side;
}
export function stepRace(r:Race,input:Controls,dt:number){
 dt=Math.max(0,Math.min(dt,.05));if(!dt)return;
 r.elapsed+=dt;r.cooldown=Math.max(0,r.cooldown-dt);r.impact=Math.max(0,r.impact-dt*2.5);if(!r.cooldown)r.feedback='';
 const damageBefore=r.damage??0;
 const oldSpeed=r.speed*(r.reversing?-1:1),oldHeading=r.heading,oldDistance=r.distance,oldOffset=r.offset,oldRail=r.rail;
 input=playerDrive(r,r.speed,input,dt);
 prepareDraft(r,r.draft,r.traffic,dt,input.throttle??Number(input.gas),input.braking??Number(input.brake),r.boostPhase!=='idle'||!!r.rail||!!r.feedback);
 const topSpeed=draftLimit(r,r.draft);
 const direction=r.reversing?-1:1;
 const finite=(value:number)=>Number.isFinite(value)?value:0;
 const target=Math.max(-1,Math.min(1,finite(input.steer??(Number(input.right)-Number(input.left)))));
 const throttle=Math.max(0,Math.min(1,finite(input.throttle??Number(input.gas))));
 const braking=Math.max(0,Math.min(1,finite(input.braking??Number(input.brake))));
 // About 150 ms to settle, including at rest. Wheel angle does not translate a stopped car.
 r.steering+=(target-r.steering)*(1-Math.exp(-dt*vehicleProfile(r.vehicleId).response));
 // A low-speed pad must not lock a held accelerator to its sampled target.
 // Once its initial kick is complete, hand back to the motor below normal top
 // speed. Above it, retain the temporary hold/fade instead of cancelling boost.
 if(throttle>0&&r.speed<topSpeed&&(r.boostPhase==='holding'||r.boostPhase==='fading'))cancelBoost(r);
 // Optional pedal-free cruise never overrides braking, impacts or the boost profile.
 if(r.reversing){
  cancelBoost(r);cancelDraft(r.draft);
  r.speed=Math.max(0,Math.min(PLAYER_REVERSE_SPEED,r.speed+(braking>0?-BRAKE_DECELERATION*braking:throttle>0?5*throttle:-COAST_DECELERATION)*dt));
 }else if(braking>0){
  cancelBoost(r);
  r.speed=Math.max(0,r.speed-(BRAKE_DECELERATION*braking+(oldRail?12:0))*dt);
 }else if(r.boostPhase!=='idle'){
  r.speed=advanceBoost(r,r.speed,dt);
 }else{
  // Releasing the brake above normal maximum eases down instead of snapping to 350.
  const acceleration=r.speed>topSpeed?-7:throttle>0?(15.4*vehicleProfile(r.vehicleId).acceleration+draftAcceleration(r.draft))*throttle:input.holdSpeed===true?0:-COAST_DECELERATION;
  const cap=Math.max(topSpeed,r.speed);
  r.speed=Math.max(0,Math.min(cap,r.speed+(acceleration-(oldRail?12:0))*dt));
 }
 const yaw=endlessGripYaw(r.steering*r.speed*STEERING_CURVATURE*steeringGain(r.speed)*vehicleProfile(r.vehicleId).steering,r.speed,roadBank(r.distance,r.courseSeed));
 r.heading=Math.max(-.65,Math.min(.65,r.heading+direction*yaw*dt));
 r.distance+=direction*r.speed*Math.cos(r.heading)*dt;
 r.offset=(oldOffset*Math.cos(roadBank(oldDistance,r.courseSeed))+direction*r.speed*Math.sin(r.heading)*dt-(roadAt(r.distance,r.courseSeed).x-roadAt(oldDistance,r.courseSeed).x))/Math.cos(roadBank(r.distance,r.courseSeed));
 if(r.distance<0){r.distance=0;r.offset=oldOffset;r.heading=oldHeading;r.speed=0;}
 guardrail(r,oldRail,dt);
 const states=r.traffic.map(car=>{car.playerHit=false;return {car,distance:car.distance,offset:car.offset,pace:car.speed,previousSpeed:car.motionSpeed??car.speed};});
 for(const state of states){
  const {car}=state;
  const boost=car.boost;
  if(car.driver&&(!boost||boost.boostPhase==='idle'))car.speed=stepTrafficDriver(car.driver,car.speed,dt);
  if(boost&&boost.boostPhase!=='idle')boost.speed=advanceBoost(boost,boost.speed,dt);
  car.draft??=createDraft();
  prepareDraft(car,car.draft,[...r.traffic,{id:-1,distance:oldDistance,offset:oldOffset,speed:r.speed,reversing:r.reversing}],dt,1,0,!!car.contact||!!boost&&boost.boostPhase!=='idle');
  const draftSpeed=Math.min(draftLimit(car,car.draft),Math.max(car.speed,state.previousSpeed)+draftAcceleration(car.draft)*dt);
  const desired=boost&&boost.boostPhase!=='idle'?boost.speed:draftAcceleration(car.draft)>0?draftSpeed:car.speed;
  const lookAhead=Math.max(32,desired*.7);
  stepTrafficTactics(r,car,desired,dt);
  const ahead=r.traffic.filter(other=>other!==car&&Math.abs(other.offset-car.offset)<CAR_WIDTH&&other.distance>car.distance&&other.distance-car.distance<lookAhead).sort((a,b)=>a.distance-b.distance)[0];
  const aheadPace=ahead?.boost&&ahead.boost.boostPhase!=='idle'?ahead.boost.speed:ahead?.motionSpeed??ahead?.speed;
  const corner=cornerSpeed(car.distance,r.courseSeed);
  let pace=Math.min(corner>=MAX_SPEED-1e-8?desired:corner,ahead?Math.min(desired,Math.max(0,aheadPace!-3)):desired);
  if(Math.abs(oldOffset-car.offset)<CAR_WIDTH&&oldDistance>car.distance&&oldDistance-car.distance<lookAhead)pace=Math.min(pace,Math.max(0,(r.reversing?-1:1)*r.speed*Math.cos(r.heading)));
  // A blocked AI must still brake; a boost never overrides its obstacle avoidance.
  if(pace<desired-1e-8&&car.draft)cancelDraft(car.draft);
  if(boost&&pace<desired-1e-8){cancelBoost(boost);boost.speed=Math.min(pace,car.speed);}
  state.pace=pace;car.distance+=pace*dt;
  car.offset+=Math.sign(car.target-car.offset)*Math.min(Math.abs(car.target-car.offset),dt*laneChangeSpeed(car));
 }
 // Resolve the field front-to-back: AI cars are solid to each other as well.
 // Sweeping catches a merging car before it clips sideways through another rival.
 const ordered=[...states].sort((a,b)=>b.distance-a.distance||a.car.id-b.car.id);
 for(let i=1;i<ordered.length;i++){
  const rear=ordered[i];
  for(let j=0;j<i;j++){
   const front=ordered[j];
   const hit=sweepCar(rear.offset-front.offset,rear.distance-front.distance,rear.car.offset-front.car.offset,rear.car.distance-front.car.distance,contactWidth(rear.car.vehicleId,front.car.vehicleId),contactLength(rear.car.vehicleId,front.car.vehicleId));
   if(!hit)continue;
   if(hit.axis==='x'){rear.car.offset=rear.offset;front.car.offset=front.offset;} // Wait laterally; never shove a neighbour into the rail.
   else rear.car.distance=Math.min(rear.car.distance,front.car.distance-contactLength(rear.car.vehicleId,front.car.vehicleId)-.02);
   rear.pace=Math.max(0,(rear.car.distance-rear.distance)/dt);
   if(hit.axis==='z')rear.car.speed=Math.min(rear.car.speed,front.pace);
   if(rear.car.boost)cancelBoost(rear.car.boost);if(rear.car.draft)cancelDraft(rear.car.draft);if(front.car.draft)cancelDraft(front.car.draft);
  }
 }
 const contacts=states.map(state=>({state,contact:sweepCar(oldOffset-state.offset,oldDistance-state.distance,r.offset-state.car.offset,r.distance-state.car.distance,contactWidth(r.vehicleId,state.car.vehicleId),contactLength(r.vehicleId,state.car.vehicleId))}))
  .filter(entry=>entry.contact!==null).sort((a,b)=>a.contact!.time-b.contact!.time);
 const touched=new Set<number>();
 const velocity={x:(r.offset-oldOffset)/dt,z:(r.distance-oldDistance)/dt};
 for(const {state,contact} of contacts){
  const {car}=state;const hit=contact!;touched.add(car.id);const gap=contactLength(r.vehicleId,car.vehicleId),width=contactWidth(r.vehicleId,car.vehicleId);
  if(!car.contact){
   const relative=hit.axis==='x'?velocity.x-(car.offset-state.offset)/dt:velocity.z-(car.distance-state.distance)/dt;
   crashDamage(r,Math.max(0,-hit.side*relative));
  }
  if(hit.axis==='z'&&hit.side<0){
   car.playerHit=true;
   const worldX=roadAt(r.distance,r.courseSeed).x+r.offset;
   r.distance=Math.max(oldDistance,Math.min(r.distance,car.distance-gap-.002));
   car.distance=Math.max(car.distance,r.distance+gap+.002);
   r.offset=worldX-roadAt(r.distance,r.courseSeed).x;
   const pace=state.pace/Math.max(.7,Math.cos(r.heading));
   if(!car.contact){r.speed=Math.min(r.speed*.55,pace);impact(r,'hit',1);}
   else {r.speed=Math.min(r.speed,pace);r.feedback='hit';}
  }else if(hit.axis==='z'){
   // A player reversing into rear traffic must stop too, not push it backwards.
   if(r.reversing&&r.distance<oldDistance-1e-9){
    r.distance=oldDistance+(r.distance-oldDistance)*hit.time;r.speed=0;car.playerHit=true;impact(r,'hit',.7);
   }
   // Rear traffic must brake, not push or drive through a stationary player.
   car.distance=Math.min(car.distance,r.distance-gap-.002);
  }else{
   car.playerHit=true;
   r.offset=car.offset+hit.side*(width+.002);
   if(!car.contact){r.speed*=.7;impact(r,'hit',.7);}else r.speed=Math.max(0,r.speed-6*dt);
   if((r.heading-roadHeading(r.distance,r.courseSeed))*hit.side<0)r.heading=roadHeading(r.distance,r.courseSeed);
  }
 }
 // Keep the complete body inside the rails after every collision correction too.
 guardrail(r,oldRail,0);
 for(const {car,distance:previousDistance,previousSpeed} of states){
  const motionSpeed=Math.max(0,(car.distance-previousDistance)/dt);
  car.brake=stepTrafficBrake(previousSpeed,motionSpeed,dt,car.brake);car.motionSpeed=motionSpeed;
  const relative=car.distance-r.distance;
  car.contact=touched.has(car.id)||(Math.abs(relative)<contactLength(r.vehicleId,car.vehicleId)+.08&&Math.abs(car.offset-r.offset)<contactWidth(r.vehicleId,car.vehicleId)+.08);
  if(relative< -CAR_GAP&&!car.passed){car.passed=true;r.overtakes++;}
  if(relative< -300||relative>1100){
   const first=Math.floor(random(r)*16);
   for(let i=0;i<16;i++){
    const pressure=trafficPressure(r.distance,r.courseSeed);
    const candidate=r.distance+350+(1-pressure)*170+((first+i)%12)*(40+(1-pressure)*16);
    if(!r.traffic.some(other=>other!==car&&Math.abs(other.distance-candidate)<35)){car.distance=candidate;break;}
   }
   car.boost=undefined;car.draft=undefined;car.tactics=undefined;car.brake=undefined;car.motionSpeed=undefined;
   car.offset=car.target=[-6,0,6][Math.floor(random(r)*3)];car.passed=false;car.contact=false;car.driver=createTrafficDriver((random(r)*4294967296)>>>0,car.id);car.speed=car.driver.cruise;
  }
 }
 // Collisions cancel the boost immediately and never restore its old target speed.
 if(r.rail||touched.size){cancelDraft(r.draft);cancelBoost(r);r.speed=Math.min(r.speed,MAX_SPEED);}
 if(!r.reversing&&r.distance>oldDistance&&r.speed>.05){
  // Earliest swept contact wins if a lateral move touches both alternatives.
  const choices=roadPadsBetween(r.courseSeed,oldDistance,r.distance).filter(pad=>pad.id>r.padLast&&crossesBoost(pad,oldDistance,oldOffset,r.distance,r.offset));
  choices.sort((a,b)=>padContactAt(a,oldDistance,oldOffset,r.distance,r.offset)!-padContactAt(b,oldDistance,oldOffset,r.distance,r.offset)!||a.id-b.id);
  for(const pad of choices){
   if(pad.id<=r.padLast)continue;r.padLast=pad.id;
   if(pad.kind==='boost'){
    if(pad.id<=r.boostLast)continue;r.boostLast=pad.id;
    if(!braking&&!r.rail&&!touched.size){activateBoost(r,r.speed,speedLimit(r,ABSOLUTE_TOP_SPEED),speedLimit(r));cancelDraft(r.draft);r.boostCount++;}
   }else if(!r.rail&&!touched.size){
    if(pad.kind==='time')r.timePadCount++;
    else{const before=damageFraction(r);r.damage=Math.max(0,before-REPAIR_PAD_FRACTION);if(r.damage<before)r.repairPadCount++;}
   }
  }
 }
 for(const state of states){
  const {car}=state;
  // Recycling teleports a rival: never interpret that as sweeping over every pad.
  if(touched.has(car.id)){if(car.boost)cancelBoost(car.boost);if(car.draft)cancelDraft(car.draft);continue;}
  if(car.distance-state.distance>state.pace*dt+.001||car.distance<=state.distance)continue;
  for(const pad of boostPadsBetween(r.courseSeed,state.distance,car.distance)){
   if(pad.id<=(car.boost?.last??-1)||!crossesBoost(pad,state.distance,state.offset,car.distance,car.offset))continue;
   car.boost??={...boostState(),speed:state.pace,last:-1};car.boost.last=pad.id;
   if(state.pace>.05){car.boost.speed=state.pace;activateBoost(car.boost,state.pace);if(car.draft)cancelDraft(car.draft);}
  }
 }
 // Damage also limits draft/boost assistance; an impact cannot be undone by an old target.
 r.speed=Math.min(r.speed,speedLimit(r,ABSOLUTE_TOP_SPEED));
 if(r.boostPhase==='idle'&&r.draft.remaining<=0&&(r.damage??0)>damageBefore)r.speed=Math.min(r.speed,speedLimit(r));
 r.acceleration+=(Math.max(-45,Math.min(20,(direction*r.speed-oldSpeed)/dt))-r.acceleration)*(1-Math.exp(-dt*8));
 r.gForces=stepGForces(r.gForces,oldSpeed,oldHeading,direction*r.speed,r.heading,dt);
}
