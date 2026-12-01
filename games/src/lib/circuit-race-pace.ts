import {carCourse} from './circuit-car-course.ts';
import {circuitRacingPoint,circuitLineCurvature} from './circuit-racing-path.ts';
import {angleDifference} from './circuit-course.ts';
import {steeringGain} from './race-handling.ts';
import type {CircuitCar} from './circuit-run.ts';
import {CIRCUIT_STEERING_CURVATURE} from './circuit-course.ts';
import {bankedCornerSpeed,NEON_CIRCUIT} from './circuit-course.ts';
import type {RoadCourse} from './road-frame.ts';
import {MAX_SPEED} from './race-engine.ts';
/** Racing, not commuter, profiles. All cars share the player's 350 km/h cap,
 * acceleration and tyre grip. Differences come from corner confidence and when
 * they brake; no player-position-dependent rubber banding or catch-up boosts. */
export const CIRCUIT_RACE_PROFILES=[
 {corner:1.015,braking:32},{corner:1.035,braking:34},{corner:1.005,braking:31},
 {corner:1.025,braking:33},{corner:.985,braking:30},{corner:1.01,braking:32},{corner:.995,braking:31}
] as const;
function createPace(course:RoadCourse){
const CIRCUIT_LENGTH=course.length,circuitFrame=course.sample;
const targets=new Map<number,number>(),corners=new Map<number,number>();
const wrap=(s:number)=>((s%CIRCUIT_LENGTH)+CIRCUIT_LENGTH)%CIRCUIT_LENGTH;
function cornerAt(distance:number,racingLine:boolean,lane:number){
 const distanceKey=Math.floor(wrap(distance)),key=(distanceKey*2+Number(racingLine))*3+lane;let speed=corners.get(key);
 if(speed===undefined){const frame=circuitFrame(distanceKey),bend=course.id==='jacktools-speedway'?frame.curvature/(1-frame.curvature*[-3.4,0,3.4][lane]*Math.cos(frame.bank)):frame.curvature;speed=bankedCornerSpeed(racingLine?-circuitLineCurvature(distanceKey,course):bend,frame.bank);corners.set(key,speed);}
 return speed;
}
function circuitRacePace(distance:number,id:number,racingLine=true,offset=0){
 const lane=course.id==='jacktools-speedway'?(offset< -1.7?0:offset>1.7?2:1):1;
 const index=((id-1)%CIRCUIT_RACE_PROFILES.length+CIRCUIT_RACE_PROFILES.length)%CIRCUIT_RACE_PROFILES.length;
 const segment=Math.floor(wrap(distance)/2),key=((segment*CIRCUIT_RACE_PROFILES.length+index)*2+Number(racingLine))*3+lane,cached=targets.get(key);if(cached!==undefined)return cached;
 const profile=CIRCUIT_RACE_PROFILES[index];let speed=MAX_SPEED;
 for(let ahead=0;ahead<=240;ahead+=10){
  const corner=Math.min(MAX_SPEED,Math.min(cornerAt(segment*2+ahead,racingLine,lane),cornerAt(segment*2+ahead+5,racingLine,lane))*profile.corner);
  speed=Math.min(speed,Math.sqrt(corner*corner+2*profile.braking*Math.max(0,ahead-12)));
 }
 targets.set(key,speed);return speed;
}

return circuitRacePace;
}
const paces=new WeakMap<RoadCourse,ReturnType<typeof createPace>>();
export function circuitRacePace(s:number,id:number,line=true,course=NEON_CIRCUIT,offset=0){let p=paces.get(course);if(!p){p=createPace(course);paces.set(course,p);}return p(s,id,line,offset);}

/** Follow the actual smooth racing path, including its lateral slope, rather
 * than chasing an offset target late through an S-bend. No extra tyre grip. */
export function steerCircuitRaceLine(car:CircuitCar,target:number){
 const course=carCourse(car);
 const a=circuitRacingPoint(car.distance-2,course),b=circuitRacingPoint(car.distance+2,course);
 const heading=Math.atan2(b.x-a.x,b.z-a.z);
 const desired=heading+Math.atan2((target-car.offset)*1.5,Math.max(12,car.speed));
 // X/Z signed cross-product curvature has the opposite sign to atan2(X,Z).
 const yaw=-circuitLineCurvature(car.distance,course)*car.speed+angleDifference(desired,car.heading)*3.5;
 return Math.max(-1,Math.min(1,yaw/(Math.max(3,car.speed)*CIRCUIT_STEERING_CURVATURE*steeringGain(car.speed))));
}
