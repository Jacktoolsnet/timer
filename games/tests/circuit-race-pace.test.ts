import {test} from 'node:test';
import assert from 'node:assert/strict';
import {circuitRacePace,CIRCUIT_RACE_PROFILES,steerCircuitRaceLine} from '../src/lib/circuit-race-pace.ts';
import {createCircuitRun,stepCircuitRun} from '../src/lib/circuit-run.ts';
import {emptyControls,FIXED_STEP,MAX_SPEED,PLAYER_LIMIT} from '../src/lib/race-engine.ts';
import {CIRCUIT_LENGTH,angleDifference} from '../src/lib/circuit-course.ts';
import {LATERAL_GRIP} from '../src/lib/race-handling.ts';
import {circuitIdealOffset,circuitRacingPoint} from '../src/lib/circuit-racing-path.ts';

test('race profiles are periodic, bounded, distinct and use the full shared straight-line top speed',()=>{
 const fastest=new Set<number>();let top=0;
 for(let s=0;s<CIRCUIT_LENGTH;s+=11){
  const values=CIRCUIT_RACE_PROFILES.map((_,i)=>circuitRacePace(s,i+1));
  for(let i=0;i<values.length;i++){assert.ok(Number.isFinite(values[i])&&values[i]>0&&values[i]<=MAX_SPEED);assert.ok(Math.abs(values[i]-circuitRacePace(s+CIRCUIT_LENGTH,i+1))<1e-8);top=Math.max(top,values[i]);}
  fastest.add(values.findIndex(v=>v===Math.max(...values)));
 }
 assert.equal(top,MAX_SPEED);assert.ok(fastest.size>1,'different corner/braking profiles, shared straight cap');
});
test('unobstructed rivals finish three competitive laps without walls, boosted acceleration or extra grip',()=>{
 const times:number[]=[];
 for(let id=1;id<=7;id++){
  const run=createCircuitRun();run.phase='racing';run.player.distance=-100;run.player.offset=-PLAYER_LIMIT;
  const car=run.cars.find(c=>c.id===id)!;run.cars=[car,run.player];let maximum=0;
  for(let i=0;i<190/FIXED_STEP&&car.finishTime===null;i++){
   const speed=car.speed,heading=car.heading;stepCircuitRun(run,emptyControls(),FIXED_STEP);maximum=Math.max(maximum,car.speed);
   assert.ok(car.speed-speed<=15.4*FIXED_STEP+1e-8,'same motor acceleration as the player');
   assert.ok(Math.abs(angleDifference(car.heading,heading))*car.speed/FIXED_STEP<=LATERAL_GRIP+1e-6,'shared grip budget');
   assert.ok(Math.abs(car.offset)<PLAYER_LIMIT-.01,'sportier does not mean riding the wall');assert.ok(car.speed<=MAX_SPEED);
  }
  assert.ok(car.finishTime!==null&&car.finishTime<180,`rival ${id}: ${car.finishTime}`);assert.ok(maximum>330/3.6);
  assert.ok(!car.ai?.recovery);times.push(car.finishTime!);
 }
 assert.ok(Math.max(...times)-Math.min(...times)>4,'real pace differences, not seven identical cars');
});
test('the full field stays competitive without creating another launch pile-up',()=>{
 const run=createCircuitRun();run.phase='racing';run.player.offset=-PLAYER_LIMIT;run.player.distance=-100;
 for(let i=0;i<205/FIXED_STEP&&run.cars.some(c=>c.id!==0&&c.finishTime===null);i++){
  const speeds=run.cars.map(c=>c.speed);stepCircuitRun(run,emptyControls(),FIXED_STEP);
  run.cars.forEach((car,i)=>{if(car.id!==0&&car.finishTime===null)assert.ok(speeds[i]-car.speed<=48*FIXED_STEP+.001,'no impact speed loss while racing');});
 }
 const times=run.cars.filter(c=>c.id!==0).map(c=>c.finishTime);
 assert.ok(times.every(t=>t!==null&&t<200));assert.ok(Math.min(...times as number[])<180);assert.equal(run.collisions,0);
});
test('racing-path steering bends in the course direction, not the opposite curvature convention',()=>{
 const run=createCircuitRun(),car=run.cars[0];
 const headingAt=(s:number)=>{const a=circuitRacingPoint(s-2),b=circuitRacingPoint(s+2);return Math.atan2(b.x-a.x,b.z-a.z);};
 for(const s of [900,1480,1800,2300]){
  car.distance=s;car.offset=circuitIdealOffset(s);car.heading=headingAt(s);car.speed=30;
  const steer=steerCircuitRaceLine(car,car.offset);assert.ok(Number.isFinite(steer)&&Math.abs(steer)<=1);
  const bend=angleDifference(headingAt(s+.5),headingAt(s-.5));assert.ok(steer*bend>0,'feed-forward must turn with, not against, the racing path');
 }
});
