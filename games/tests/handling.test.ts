import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LATERAL_GRIP,CORNER_GRIP_RESERVE,gripSpeed,gripLimitedYaw} from '../src/lib/race-handling.ts';
import {roadBank,roadCurvature,roadHeading,roadAt,cornerSpeed} from '../src/lib/race-course.ts';
import {createRace,stepRace,emptyControls,MAX_SPEED,FIXED_STEP} from '../src/lib/race-engine.ts';
import {guideSample,recommendedSpeed} from '../src/lib/driving-guide.ts';

test('guide corner limits and actual tyre capacity share a curvature-based budget with green correction room',()=>{
 for(const seed of [1,8417,123])for(let s=0;s<22000;s+=13){
  const speed=cornerSpeed(s,seed),curvature=roadCurvature(s,seed),bank=roadBank(s,seed);
  assert.ok(Number.isFinite(speed)&&speed>0&&speed<=MAX_SPEED);
  assert.ok(Math.abs(speed**2*curvature*Math.cos(bank)-9.81*Math.sin(bank))<=LATERAL_GRIP*CORNER_GRIP_RESERVE+1e-8);
 }
 // Red begins at +7%; green at the recommended speed is still below saturation.
 for(const curvature of [.002,.004,.008]){
  const speed=gripSpeed(curvature);
  assert.ok(speed**2*curvature<LATERAL_GRIP);
  assert.ok((speed*1.07)**2*curvature>LATERAL_GRIP);
 }
});

test('both steering directions saturate smoothly, without granting boosted cars extra grip',()=>{
 for(const speed of [1,20,60,MAX_SPEED,MAX_SPEED*1.3])for(const sign of [-1,1]){
  const limit=LATERAL_GRIP/speed;
  assert.equal(gripLimitedYaw(sign*limit*.5,speed),sign*limit*.5);
  assert.equal(gripLimitedYaw(sign*limit*2,speed),sign*limit);
  assert.equal(gripLimitedYaw(sign*limit,speed),sign*limit);
 }
 assert.equal(gripLimitedYaw(1,0),0);
});

test('actual player yaw, including a live boost, stays inside the lateral acceleration limit',()=>{
 for(const speed of [MAX_SPEED,MAX_SPEED*1.3])for(const sign of [-1,1]){
  const race=createRace();race.traffic=[];race.speed=speed;race.heading=0;race.steering=sign;
  if(speed>MAX_SPEED){race.boostPhase='holding';race.boostTime=1;race.boostTarget=speed;race.boostBase=MAX_SPEED;}
  stepRace(race,{...emptyControls(),steer:sign,holdSpeed:true},FIXED_STEP);
  const acceleration=Math.abs(race.heading)/FIXED_STEP*race.speed;
  assert.ok(Math.abs(acceleration-LATERAL_GRIP)<1e-10);
 }
});

// Test driver steers only: no teleporting, heading correction, speed edits or
// special player assists during the run. Both cars receive the same controller.
function bend(start:number,speed:number){
 const race=createRace();race.traffic=[];race.distance=start;race.speed=speed;race.heading=roadHeading(start);race.boostLast=Infinity;
 let maxOffset=0,firstRail=0;
 for(let frame=0;frame<2000&&race.distance<start+180;frame++){
  const target=roadHeading(race.distance+race.speed*.4)-race.offset*.02,error=target-race.heading;
  stepRace(race,{...emptyControls(),holdSpeed:true,left:error<-.012,right:error>.012},FIXED_STEP);
  maxOffset=Math.max(maxOffset,Math.abs(race.offset));firstRail||=race.rail;
 }
 assert.ok(race.distance>=start+180);
 return {race,maxOffset,firstRail};
}

test('overspeed runs wide to the outside rail on both left and right bends; green-speed cornering succeeds',()=>{
 for(const [start,outside] of [[4000,-1],[4200,1]]){
  assert.equal(guideSample(start,MAX_SPEED,8417).state,'brake');
  const target=recommendedSpeed(start,8417);
  assert.equal(guideSample(start,target,8417).state,'perfect');
  const fast=bend(start,MAX_SPEED),safe=bend(start,Math.min(190/3.6,target));
  assert.equal(fast.firstRail,outside);
  assert.equal(safe.firstRail,0);
  assert.ok(safe.maxOffset<5);
  assert.ok(fast.race.speed<MAX_SPEED,'solid rail still slows the car');
 }
});

test('slowing down restores a tighter turning radius rather than permanently losing grip',()=>{
 const curvature=(brake:boolean)=>{
  const race=createRace();race.traffic=[];race.speed=MAX_SPEED;race.heading=0;race.steering=1;
  stepRace(race,{...emptyControls(),steer:1,holdSpeed:true,brake},.05);
  return race.heading/(race.speed*.05);
 };
 assert.ok(curvature(true)>curvature(false));
 assert.ok(gripLimitedYaw(1,50)/50>gripLimitedYaw(1,MAX_SPEED)/MAX_SPEED);
});

test('a red preview is only advice: without steering the trajectory remains straight in world space',()=>{
 const race=createRace();race.traffic=[];race.distance=4000;race.heading=roadHeading(race.distance);race.speed=MAX_SPEED;race.boostLast=Infinity;
 assert.equal(guideSample(race.distance,race.speed,race.courseSeed).state,'brake');
 const heading=race.heading,start=race.distance,x=roadAt(start).x;
 for(let i=0;i<10;i++)stepRace(race,{...emptyControls(),holdSpeed:true},FIXED_STEP);
 assert.equal(race.heading,heading);assert.equal(race.speed,MAX_SPEED);
 assert.ok(Math.abs(roadAt(race.distance).x+race.offset-x-(race.distance-start)*Math.tan(heading))<1e-9);
});
