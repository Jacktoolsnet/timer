import {test} from 'node:test';
import assert from 'node:assert/strict';
import {idealOffset,racingPathX,racingPathCurvature,RACING_LINE_LIMIT} from '../src/lib/racing-path.ts';
import {recommendedSpeed,guideSample} from '../src/lib/driving-guide.ts';
import {roadBank,endlessSurface,roadAt,roadCurvature,biomeAt} from '../src/lib/race-course.ts';
import {STEERING_CURVATURE,steeringGain,LATERAL_GRIP} from '../src/lib/race-handling.ts';
import {CAR_WIDTH,ROAD_HALF_WIDTH,emptyControls,FIXED_STEP} from '../src/lib/race-engine.ts';
import {createCheckpointRun,stepCheckpointRun} from '../src/lib/checkpoint-run.ts';

test('line uses outside-entry, inside-apex and outside-exit on both bend directions, not the road centre',()=>{
 for(const [entry,apex,exit,inside] of [[4000,4100,4225,1],[4150,4300,4425,-1]]){
  assert.equal(Math.sign(roadCurvature(apex)),inside);
  assert.ok(idealOffset(entry,8417)*inside< -1);
  assert.ok(idealOffset(apex,8417)*inside>5);
  assert.ok(idealOffset(exit,8417)*inside< -1);
 }
});

test('optimised path has substantially less squared curvature than the centreline with a safe full-car corridor',()=>{
 let centre=0,line=0,excursion=0;
 for(let distance=0;distance<22000;distance+=5){
  const offset=idealOffset(distance,8417),curvature=racingPathCurvature(distance,8417);
  assert.ok(Number.isFinite(offset)&&Number.isFinite(curvature));
  assert.ok(Math.abs(offset)<=RACING_LINE_LIMIT+1e-9);
  assert.ok(Math.abs(offset)+CAR_WIDTH/2+.48<ROAD_HALF_WIDTH);
  centre+=roadCurvature(distance)**2;line+=curvature**2;excursion=Math.max(excursion,Math.abs(offset));
  const sample=guideSample(distance,50,8417);assert.ok(Math.abs(sample.x-endlessSurface(distance,-offset,.12,8417).x)<1e-8);
 }
 assert.ok(line<centre*.7);assert.ok(excursion>5.5);
});

test('seeded line and its curvature stay smooth through window seams, S-bends and biome joins',()=>{
 for(const seed of [1,8417,123])for(let s=640;s<18000;s+=640){
  assert.ok(Math.abs(idealOffset(s-.001,seed)-idealOffset(s+.001,seed))<.001);
  assert.ok(Math.abs(racingPathCurvature(s-.001,seed)-racingPathCurvature(s+.001,seed))<.000002);
 }
 for(let s=1190;s<18000;s+=1200)for(let i=0;i<20;i++){
  const a=idealOffset(s+i,8417),b=idealOffset(s+i+1,8417);assert.ok(Math.abs(a-b)<.2);
 }
});

test('world-anchored path is unchanged after cache eviction and is finite at very long distances',()=>{
 const distances=[0,638,640,642,4100,100000000],before=distances.map(s=>[idealOffset(s,8417),racingPathCurvature(s,8417)]);
 for(let s=0;s<100000;s+=640)idealOffset(s,123);
 assert.deepEqual(distances.map(s=>[idealOffset(s,8417),racingPathCurvature(s,8417)]),before);
 assert.ok(before.flat().every(Number.isFinite));
 assert.notEqual(idealOffset(4300,8417),idealOffset(4300,123));
});

test('pace advice respects the actual line curvature, both tyre grip and available steering lock',()=>{
 for(const seed of [8417,123])for(let s=0;s<22000;s+=31){
  const speed=recommendedSpeed(s,seed),curve=racingPathCurvature(s,seed),curvature=Math.abs(curve),bank=roadBank(s,seed);
  assert.ok(Number.isFinite(speed)&&speed>0&&speed<=350/3.6);
  assert.ok(Math.abs(speed**2*curve*Math.cos(bank)-9.81*Math.sin(bank))<=LATERAL_GRIP+1e-6);
  assert.ok(curvature<=STEERING_CURVATURE*steeringGain(speed)+1e-6);
 }
});

test('following the line with ordinary inputs stays contact-free through all ten biomes within checkpoint time',()=>{
 for(const seed of [8417,123]){
  const run=createCheckpointRun(seed),race=run.race,biomes=new Set<string>();race.traffic=[];race.boostLast=Infinity;
  let maxError=0,rails=0;
  // Test-only pursuit driver. No position/heading/speed editing during the run.
  for(let frame=0;frame<24000&&run.phase!=='finished'&&race.distance<22000;frame++){
   const look=Math.max(24,race.speed*.45),target=Math.atan((racingPathX(race.distance+look,seed)-roadAt(race.distance,seed).x-race.offset)/look);
   const steer=Math.max(-1,Math.min(1,2*Math.sin(target-race.heading)/look/(STEERING_CURVATURE*steeringGain(race.speed))));
   const speed=recommendedSpeed(race.distance,seed);
   stepCheckpointRun(run,{...emptyControls(),steer,gas:race.speed<speed-.5,brake:race.speed>speed+.5},FIXED_STEP);
   maxError=Math.max(maxError,Math.abs(race.offset-idealOffset(race.distance,seed)));if(race.rail)rails++;
   biomes.add(biomeAt(race.distance,seed));
  }
  assert.equal(rails,0);assert.ok(maxError<1);assert.equal(biomes.size,10);
  assert.ok(race.distance>=22000&&run.phase==='racing'&&run.timeLeft>0);
 }
});
