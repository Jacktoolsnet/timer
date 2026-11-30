import {circuitRacingPoint,circuitLineCurvature} from './circuit-racing-path.ts';
import {angleDifference} from './circuit-course.ts';
import {steeringGain} from './race-handling.ts';
import type {CircuitCar} from './circuit-run.ts';
import {circuitFrame,CIRCUIT_LENGTH,CIRCUIT_STEERING_CURVATURE} from './circuit-course.ts';
import {corneringSpeed} from './race-handling.ts';
import {MAX_SPEED} from './race-engine.ts';
/** Racing, not commuter, profiles. All cars share the player's 350 km/h cap,
 * acceleration and tyre grip. Differences come from corner confidence and when
 * they brake; no player-position-dependent rubber banding or catch-up boosts. */
export const CIRCUIT_RACE_PROFILES=[
 {corner:1.015,braking:32},{corner:1.035,braking:34},{corner:1.005,braking:31},
 {corner:1.025,braking:33},{corner:.985,braking:30},{corner:1.01,braking:32},{corner:.995,braking:31}
] as const;
const targets=new Map<number,number>(),corners=new Map<number,number>();
const wrap=(s:number)=>((s%CIRCUIT_LENGTH)+CIRCUIT_LENGTH)%CIRCUIT_LENGTH;
function cornerAt(distance:number,racingLine:boolean){
 const distanceKey=Math.floor(wrap(distance)),key=distanceKey*2+Number(racingLine);let speed=corners.get(key);
 if(speed===undefined){speed=corneringSpeed(racingLine?circuitLineCurvature(distanceKey):circuitFrame(distanceKey).curvature,CIRCUIT_STEERING_CURVATURE);corners.set(key,speed);}
 return speed;
}
export function circuitRacePace(distance:number,id:number,racingLine=true){
 const index=((id-1)%CIRCUIT_RACE_PROFILES.length+CIRCUIT_RACE_PROFILES.length)%CIRCUIT_RACE_PROFILES.length;
 const segment=Math.floor(wrap(distance)/2),key=(segment*CIRCUIT_RACE_PROFILES.length+index)*2+Number(racingLine),cached=targets.get(key);if(cached!==undefined)return cached;
 const profile=CIRCUIT_RACE_PROFILES[index];let speed=MAX_SPEED;
 for(let ahead=0;ahead<=240;ahead+=10){
  const corner=Math.min(MAX_SPEED,Math.min(cornerAt(segment*2+ahead,racingLine),cornerAt(segment*2+ahead+5,racingLine))*profile.corner);
  speed=Math.min(speed,Math.sqrt(corner*corner+2*profile.braking*Math.max(0,ahead-12)));
 }
 targets.set(key,speed);return speed;
}

/** Follow the actual smooth racing path, including its lateral slope, rather
 * than chasing an offset target late through an S-bend. No extra tyre grip. */
export function steerCircuitRaceLine(car:CircuitCar,target:number){
 const a=circuitRacingPoint(car.distance-2),b=circuitRacingPoint(car.distance+2);
 const heading=Math.atan2(b.x-a.x,b.z-a.z);
 const desired=heading+Math.atan2((target-car.offset)*1.5,Math.max(12,car.speed));
 // X/Z signed cross-product curvature has the opposite sign to atan2(X,Z).
 const yaw=-circuitLineCurvature(car.distance)*car.speed+angleDifference(desired,car.heading)*3.5;
 return Math.max(-1,Math.min(1,yaw/(Math.max(3,car.speed)*CIRCUIT_STEERING_CURVATURE*steeringGain(car.speed))));
}
