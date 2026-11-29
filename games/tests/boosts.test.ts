import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Mesh} from 'three';
import {boostPadsBetween,crossesBoost,BOOST_LENGTH,BOOST_WIDTH} from '../src/lib/boost-layout.ts';
import {createRace,stepRace,emptyControls,roadHeading,MAX_SPEED,BOOST_SPEED,BOOST_HOLD,FIXED_STEP,PLAYER_LIMIT,roadAt} from '../src/lib/race-engine.ts';
import {createBoostStrips} from '../src/lib/boost-strips.ts';
import {createCheckpointRun} from '../src/lib/checkpoint-run.ts';
import {radarSnapshot} from '../src/lib/race-radar.ts';

test('boost layout is seeded, spaced apart and confined to one lane',()=>{
 const a=boostPadsBetween(123,0,45000);
 assert.deepEqual(a,boostPadsBetween(123,0,45000));assert.notDeepEqual(a,boostPadsBetween(456,0,45000));
 assert.deepEqual(new Set(a.map(p=>p.offset)),new Set([-6,0,6]));
 assert.ok(BOOST_WIDTH<6);
 for(let i=0;i<a.length;i++){assert.ok(Math.abs(a[i].offset)+BOOST_WIDTH/2<10);if(i)assert.ok(a[i].distance-a[i-1].distance>BOOST_LENGTH+200);}
 assert.ok(boostPadsBetween(123,1e8,1e8+1200).length<=4);
});
test('swept pad detection catches fast and lateral crossings but not the neighbouring lane',()=>{
 const pad={id:0,distance:300,offset:0};
 assert.ok(crossesBoost(pad,290,0,350,0));
 assert.ok(crossesBoost(pad,310,-5,320,5));
 assert.ok(!crossesBoost(pad,290,6,350,6));
 assert.ok(!crossesBoost(pad,100,0,200,0));
});
function trigger(){
 const race=createRace();race.traffic=[];
 const pad=boostPadsBetween(race.courseSeed,0,600)[0];
 race.distance=pad.distance-.5;race.offset=pad.offset;race.speed=MAX_SPEED;race.heading=roadHeading(race.distance);
 stepRace(race,emptyControls(),FIXED_STEP);
 return {race,pad};
}
function follow(race:ReturnType<typeof createRace>,input=emptyControls()){
 race.heading=roadHeading(race.distance);race.offset=0;stepRace(race,input,FIXED_STEP);
}
test('correct lane triggers once, reaches 400, holds, and returns smoothly to normal cruise',()=>{
 const {race,pad}=trigger();
 assert.equal(race.boostPhase,'accelerating');assert.equal(race.boostCount,1);
 race.boostLast=1e9; // Isolate this pad's complete lifecycle from subsequent pads.
 for(let i=0;i<60&&race.boostPhase==='accelerating';i++)follow(race);
 assert.equal(race.speed,BOOST_SPEED);assert.equal(race.boostPhase,'holding');
 for(let i=0;i<60;i++){follow(race);assert.equal(race.speed,BOOST_SPEED);}
 assert.ok(race.boostTime>0&&race.boostTime<BOOST_HOLD);
 for(let i=0;i<300;i++){
  const previous=race.speed;follow(race,{...emptyControls(),gas:true});
  assert.ok(race.speed<=BOOST_SPEED);assert.ok(previous-race.speed<.2);
 }
 assert.equal(race.speed,MAX_SPEED);assert.equal(race.boostPhase,'idle');assert.equal(race.boostCount,1);
 const other=createRace();other.traffic=[];other.distance=pad.distance-.5;other.offset=pad.offset===0?6:0;other.speed=MAX_SPEED;other.heading=roadHeading(other.distance);
 stepRace(other,emptyControls(),FIXED_STEP);assert.equal(other.boostPhase,'idle');
});
test('braking cancels boost and a stopped car on a pad does not launch by itself',()=>{
 const {race}=trigger();race.boostLast=1e9;race.speed=BOOST_SPEED;race.boostPhase='holding';race.boostTime=BOOST_HOLD;
 follow(race,{...emptyControls(),brake:true});assert.notEqual(race.boostPhase,'holding');assert.ok(race.speed<BOOST_SPEED);
 for(let i=0;i<240;i++)follow(race,{...emptyControls(),brake:true});assert.equal(race.speed,0);assert.equal(race.boostPhase,'idle');
 const still=createRace(),pad=boostPadsBetween(still.courseSeed,0,600)[0];still.traffic=[];still.distance=pad.distance+2;still.offset=pad.offset;
 for(let i=0;i<30;i++)stepRace(still,emptyControls(),FIXED_STEP);
 assert.equal(still.speed,0);assert.equal(still.boostCount,0);
});
test('rail and opponent contact cancel boost without restoring 400 afterwards',()=>{
 for(const kind of ['rail','car']){
  const race=createRace();race.speed=BOOST_SPEED;race.boostPhase='holding';race.boostTime=BOOST_HOLD;
  if(kind==='rail'){race.traffic=[];race.offset=PLAYER_LIMIT-.01;race.heading=roadHeading(0)+.3;}
  else {race.traffic=race.traffic.slice(0,1);race.traffic[0].distance=6;race.traffic[0].offset=race.traffic[0].target=0;}
  stepRace(race,emptyControls(),FIXED_STEP);assert.equal(race.boostPhase,'idle');assert.equal(race.boostTime,0);assert.ok(race.speed<MAX_SPEED);
  race.traffic=[];race.boostLast=1e9;
  for(let i=0;i<120;i++){follow(race,{...emptyControls(),gas:true});assert.ok(race.speed<=MAX_SPEED);}
 }
});
test('boost meshes stay bounded and radar uses the same seeded pads',()=>{
 const strips=createBoostStrips(new Scene()),race=createRace();
 strips.update(race);
 for(const mesh of strips.group.children){
  if(!mesh.visible)continue;
  const pad=mesh.userData.pad;
  assert.ok(mesh instanceof Mesh);
  const firstX=mesh.geometry.attributes.position.getX(0);
  assert.ok(Math.abs(firstX-(-roadAt(pad.distance).x-pad.offset-BOOST_WIDTH/2))<.0001);
 }
 for(const distance of [0,1200,1e8]){race.distance=distance;strips.update(race);assert.equal(strips.group.children.length,6);}
 const run=createCheckpointRun();const snapshot=radarSnapshot(run);
 assert.equal(snapshot.boosts.length,boostPadsBetween(run.race.courseSeed,-80,2000).length);
 assert.ok(snapshot.boosts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});
test('a long pad activates only once and boosting does not mutate the layout seed',()=>{
 const {race,pad}=trigger(),seed=race.courseSeed;
 for(let i=0;i<10;i++){
  race.offset=pad.offset;race.heading=roadHeading(race.distance);stepRace(race,emptyControls(),FIXED_STEP);
 }
 assert.equal(race.boostCount,1);assert.equal(race.boostLast,pad.id);assert.equal(race.courseSeed,seed);
 assert.ok(race.distance<pad.distance+BOOST_LENGTH);
});
