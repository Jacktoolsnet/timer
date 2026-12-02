import {vehicleProfile} from './race-vehicle.ts';
import {draftLimit,draftAcceleration,cancelDraft} from './race-draft.ts';
import {carCourse} from './circuit-car-course.ts';
import {crashDamage,scrapeDamage,speedLimit} from './race-damage.ts';
import {PLAYER_REVERSE_SPEED} from './player-drive.ts';
import {circuitGripYaw,angleDifference,CIRCUIT_STEERING_CURVATURE} from './circuit-course.ts';
import {MAX_SPEED,BRAKE_DECELERATION,COAST_DECELERATION,CAR_WIDTH,CAR_GAP,sweepCar,type Controls} from './race-engine.ts';
import {steeringGain} from './race-handling.ts';
import type {CircuitCar} from './circuit-run.ts';
export type CircuitDrive=Controls&{reverse?:boolean};
export function moveCircuitCar(c:CircuitCar,input:CircuitDrive,dt:number){
 const finite=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
 const gas=finite(input.throttle??Number(input.gas)),brake=finite(input.braking??Number(input.brake));
 const requested=input.steer??(Number(input.right)-Number(input.left));
 const target=Number.isFinite(requested)?Math.max(-1,Math.min(1,requested)):0;
 c.steering+=(target-c.steering)*(1-Math.exp(-dt*vehicleProfile(c.vehicleId).response));
 const reverse=input.reverse===true;
 const changing=reverse!==Boolean(c.reversing)&&c.speed>.01;
 if(!changing)c.reversing=reverse;
 const direction=c.reversing?-1:1;
 const normal=c.id===0?speedLimit(c):MAX_SPEED,limit=draftLimit(c,c.draft);
 if((reverse||brake>0)&&c.draft)cancelDraft(c.draft);
 const acceleration=changing?-BRAKE_DECELERATION:brake?-BRAKE_DECELERATION*brake:c.speed>limit?-7:gas?(c.reversing&&c.id===0?5:15.4*vehicleProfile(c.vehicleId).acceleration+draftAcceleration(c.draft))*gas:input.holdSpeed?0:-COAST_DECELERATION;
 c.speed=Math.max(0,Math.min(c.reversing?(c.id===0?PLAYER_REVERSE_SPEED:3):Math.max(normal,limit,c.speed),c.speed+acceleration*dt));
 const frame=carCourse(c).sample(c.distance),yaw=circuitGripYaw(c.steering*c.speed*CIRCUIT_STEERING_CURVATURE*steeringGain(c.speed)*vehicleProfile(c.vehicleId).steering,c.speed,frame.bank);
 c.heading+=direction*yaw*dt;const error=angleDifference(c.heading,frame.heading);
 const progress=direction*Math.max(0,c.speed*Math.cos(error))/Math.max(.4,1-frame.curvature*c.offset*Math.cos(frame.bank));
 c.distance+=progress*dt;c.offset+=direction*c.speed*Math.sin(error)/Math.cos(frame.bank)*dt;
 const railLimit=10-vehicleProfile(c.vehicleId).width/2;
 if(Math.abs(c.offset)>railLimit){
  const side=Math.sign(c.offset);if(c.draft)cancelDraft(c.draft);
  if(c.id===0){
   const normal=Math.max(0,side*direction*c.speed*Math.sin(error));
   if(c.railContact!==side)crashDamage(c,normal);
   if(normal>.01)scrapeDamage(c,c.speed,dt);
   c.railContact=side;
  }
  c.offset=side*railLimit;c.speed=Math.min(c.speed*.9,MAX_SPEED*.45);
  const tangent=carCourse(c).sample(c.distance).heading;if(angleDifference(c.heading,tangent)*side*direction>0)c.heading+=angleDifference(tangent,c.heading);
 }else if(Math.abs(c.offset)<railLimit-1e-6)c.railContact=0;
}

/** Signed progress is essential when a recovery manoeuvre backs out of a jam. */
export function circuitForward(car:CircuitCar){
 const frame=carCourse(car).sample(car.distance);
 return (car.reversing?-1:1)*Math.max(0,car.speed*Math.cos(angleDifference(car.heading,frame.heading)))/Math.max(.4,1-frame.curvature*car.offset*Math.cos(frame.bank));
}
export function steerCircuitCar(car:CircuitCar,target:number,reverse=false){
 const frame=carCourse(car).sample(car.distance),direction=reverse?-1:1;
 const desired=frame.heading+direction*Math.atan2((target-car.offset)*1.5,Math.max(12,car.speed));
 const progress=direction*Math.abs(circuitForward(car));
 const yaw=frame.curvature*progress+angleDifference(desired,car.heading)*3.5;
 return Math.max(-1,Math.min(1,yaw/(direction*Math.max(3,car.speed)*CIRCUIT_STEERING_CURVATURE*steeringGain(car.speed)*vehicleProfile(car.vehicleId).steering)));
}
/** Let touching cars separate naturally. Numerical initial penetration must not
 * lock both cars forever, but motion deeper into (or through) a body still hits. */
export function circuitContact(x0:number,z0:number,x1:number,z1:number,width=CAR_WIDTH,length=CAR_GAP){
 const hit=sweepCar(x0,z0,x1,z1,width,length);
 if(hit&&Math.abs(x0)<width&&Math.abs(z0)<length){
  const before=hit.axis==='x'?x0:z0,after=hit.axis==='x'?x1:z1;
  if(before*after>=0&&Math.abs(after)>Math.abs(before)+1e-9)return null;
 }
 return hit;
}
