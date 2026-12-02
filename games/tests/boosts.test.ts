import {renderedRoadSurface} from '../src/lib/endless-road-surface.ts';
import {ABSOLUTE_TOP_SPEED} from '../src/lib/race-damage.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Mesh} from 'three';
import {boostPadsBetween,crossesBoost,BOOST_LENGTH,BOOST_WIDTH} from '../src/lib/boost-layout.ts';
import {createRace,stepRace,emptyControls,roadHeading,MAX_SPEED,BOOST_HOLD,FIXED_STEP,PLAYER_LIMIT} from '../src/lib/race-engine.ts';
import {createBoostStrips} from '../src/lib/boost-strips.ts';
import {createCheckpointRun} from '../src/lib/checkpoint-run.ts';
import {radarSnapshot} from '../src/lib/race-radar.ts';
const BOOST_SPEED=ABSOLUTE_TOP_SPEED;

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
 stepRace(race,{...emptyControls(),holdSpeed:true},FIXED_STEP);
 return {race,pad};
}
function follow(race:ReturnType<typeof createRace>,input:Parameters<typeof stepRace>[1]={...emptyControls(),holdSpeed:true}){
 race.heading=roadHeading(race.distance);race.offset=0;stepRace(race,input,FIXED_STEP);
}
test('correct lane triggers once, reaches the capped 130%, holds, and returns smoothly to normal cruise',()=>{
 const {race,pad}=trigger();
 assert.equal(race.boostPhase,'accelerating');assert.equal(race.boostCount,1);
 race.boostLast=1e9; // Isolate this pad's complete lifecycle from subsequent pads.
 for(let i=0;i<60&&race.boostPhase==='accelerating';i++)follow(race);
 assert.equal(race.speed,BOOST_SPEED);assert.equal(race.boostPhase,'holding');
 for(let i=0;i<60;i++){follow(race);assert.equal(race.speed,BOOST_SPEED);}
 assert.ok(race.boostTime>0&&race.boostTime<BOOST_HOLD);
 for(let i=0;i<300;i++){
  const previous=race.speed;follow(race,{...emptyControls(),gas:true});
  assert.ok(race.speed<=BOOST_SPEED);assert.ok(previous-race.speed<.3);
 }
 assert.equal(race.speed,MAX_SPEED);assert.equal(race.boostPhase,'idle');assert.equal(race.boostCount,1);
 const other=createRace();other.traffic=[];other.distance=pad.distance-.5;other.offset=pad.offset===0?6:0;other.speed=MAX_SPEED;other.heading=roadHeading(other.distance);
 stepRace(other,emptyControls(),FIXED_STEP);assert.equal(other.boostPhase,'idle');
});
test('braking cancels boost and a stopped car on a pad does not launch by itself',()=>{
 const {race}=trigger();race.boostLast=1e9;race.speed=BOOST_SPEED;race.boostPhase='holding';race.boostTime=BOOST_HOLD;race.boostBase=MAX_SPEED;race.boostTarget=BOOST_SPEED;
 follow(race,{...emptyControls(),brake:true});assert.notEqual(race.boostPhase,'holding');assert.ok(race.speed<BOOST_SPEED);
 while(race.speed>0)follow(race,{...emptyControls(),brake:true});assert.equal(race.speed,0);assert.equal(race.boostPhase,'idle');
 const still=createRace(),pad=boostPadsBetween(still.courseSeed,0,600)[0];still.traffic=[];still.distance=pad.distance+2;still.offset=pad.offset;
 for(let i=0;i<30;i++)stepRace(still,emptyControls(),FIXED_STEP);
 assert.equal(still.speed,0);assert.equal(still.boostCount,0);
});
test('rail and opponent contact cancel boost without restoring boosted speed afterwards',()=>{
 for(const kind of ['rail','car']){
  const race=createRace();race.speed=BOOST_SPEED;race.boostPhase='holding';race.boostTime=BOOST_HOLD;race.boostBase=MAX_SPEED;race.boostTarget=BOOST_SPEED;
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
  assert.ok(Math.abs(firstX-renderedRoadSurface(pad.distance,-pad.offset-BOOST_WIDTH/2,.06).x)<.0001);
 }
 for(const distance of [0,1200,1e8]){race.distance=distance;strips.update(race);assert.equal(strips.group.children.length,12);}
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

test('boost is 30 percent of entry speed, not a fixed 400 km/h target',()=>{
 for(const kmh of [30,100,200,350]){
  const race=createRace();race.traffic=[];
  const pad=boostPadsBetween(race.courseSeed,0,600)[0];
  race.distance=pad.distance-.001;race.offset=pad.offset;race.speed=kmh/3.6;race.heading=roadHeading(race.distance);
  stepRace(race,{...emptyControls(),holdSpeed:true},FIXED_STEP);
  assert.ok(Math.abs(race.boostTarget-Math.min(ABSOLUTE_TOP_SPEED,kmh/3.6*1.3))<1e-10);
  const target=race.boostTarget;race.boostLast=1e9;
  for(let i=0;i<100&&race.boostPhase==='accelerating';i++)follow(race);
  assert.equal(race.speed,target);
  for(let i=0;i<330;i++)follow(race);
  assert.ok(Math.abs(race.speed-kmh/3.6)<1e-9);
 }
});
test('AI uses the same pads and 30 percent envelope, once per crossing',()=>{
 const race=createRace(),pad=boostPadsBetween(race.courseSeed,0,600)[0];
 const car=race.traffic[0];race.traffic=[car];
 car.distance=pad.distance-.001;car.offset=car.target=pad.offset;car.speed=30;car.driver=undefined;
 stepRace(race,emptyControls(),FIXED_STEP);
 assert.equal(car.boost?.boostTarget,39);assert.equal(car.boost?.boostBase,30);
 assert.equal(car.boost?.last,pad.id);
 for(let i=0;i<50;i++)stepRace(race,emptyControls(),FIXED_STEP);
 assert.equal(car.boost?.boostTarget,39);assert.equal(car.boost?.boostPhase,'holding');
 assert.equal(car.boost?.speed,39);
 const before=car.distance;stepRace(race,emptyControls(),FIXED_STEP);
 assert.ok(Math.abs(car.distance-before-39*FIXED_STEP)<1e-8);
 for(let i=0;i<300;i++)stepRace(race,emptyControls(),FIXED_STEP);
 assert.equal(car.boost?.boostPhase,'idle');assert.equal(car.speed,30);
});
test('AI in the other lane does not boost, recycled rivals do not sweep over distant pads',()=>{
 const race=createRace(),pad=boostPadsBetween(race.courseSeed,0,600)[0],car=race.traffic[0];race.traffic=[car];
 car.distance=pad.distance-.001;car.offset=car.target=pad.offset===0?6:0;
 stepRace(race,emptyControls(),FIXED_STEP);assert.equal(car.boost,undefined);
 car.distance=-310;stepRace(race,emptyControls(),FIXED_STEP);
 assert.ok(car.distance>300);
 assert.equal(car.boost,undefined);
});

test('boosted AI still brakes behind traffic and cancels its boost on player contact',()=>{
 const race=createRace(),car=race.traffic[0],ahead=race.traffic[1];
 car.distance=100;car.offset=car.target=0;car.speed=30;car.driver=undefined;
 car.boost={boostPhase:'holding',boostTime:2,boostBase:30,boostTarget:39,speed:39,last:0};
 ahead.distance=116;ahead.offset=ahead.target=0;ahead.speed=15;ahead.driver=undefined;race.traffic=[car,ahead];
 const before=car.distance;stepRace(race,emptyControls(),FIXED_STEP);
 assert.ok(car.distance-before<=15*FIXED_STEP);
 assert.equal(car.boost.boostPhase,'idle');
 const contact=createRace(),other=contact.traffic[0];contact.traffic=[other];
 other.distance=4;other.offset=other.target=0;other.speed=30;other.driver=undefined;
 other.boost={boostPhase:'holding',boostTime:2,boostBase:30,boostTarget:39,speed:39,last:0};
 stepRace(contact,emptyControls(),FIXED_STEP);assert.equal(other.boost.boostPhase,'idle');
});

test('passed boost strips remain visible across the rear mirror road window',()=>{
 const strips=createBoostStrips(new Scene()),race=createRace(),pad=boostPadsBetween(race.courseSeed,0,600)[0];
 race.distance=pad.distance+100;strips.update(race);
 const behind=strips.group.children.find(mesh=>mesh.visible&&mesh.userData.pad.id===pad.id) as Mesh;
 assert.ok(behind);assert.ok(behind.geometry.attributes.position.getZ(0)<-90);
 assert.equal(strips.group.children.length,12);
});

test('held keyboard or analog throttle continues past a low-speed pad target without a forced hold or slowdown',()=>{
 for(const kmh of [30,100,200])for(const input of [{...emptyControls(),gas:true},{...emptyControls(),throttle:.5}]){
  const race=createRace();race.traffic=[];
  const pad=boostPadsBetween(race.courseSeed,0,600)[0];
  race.distance=pad.distance-.001;race.offset=pad.offset;race.speed=kmh/3.6;race.heading=roadHeading(race.distance);
  stepRace(race,input,FIXED_STEP);assert.equal(race.boostPhase,'accelerating');
  const target=race.boostTarget;race.boostLast=Infinity;
  let passedTarget=false;
  for(let i=0;i<1200;i++){
   const previous=race.speed;follow(race,input);
   assert.ok(race.speed>previous||race.speed===MAX_SPEED,'held gas never plateaus or loses speed below 350');
   assert.ok(race.speed<=MAX_SPEED);passedTarget ||= race.speed>target;
  }
  assert.ok(passedTarget);assert.equal(race.speed,MAX_SPEED);assert.equal(race.boostPhase,'idle');assert.equal(race.boostCount,1);
 }
});
test('pressing gas during a low-speed boost hold or fade immediately restores normal acceleration',()=>{
 for(const phase of ['holding','fading'] as const){
  const race=createRace();race.traffic=[];race.boostLast=Infinity;
  race.speed=130/3.6;race.boostPhase=phase;race.boostTime=1;race.boostBase=100/3.6;race.boostTarget=race.speed;
  const previous=race.speed;follow(race,{...emptyControls(),gas:true,holdSpeed:true});
  assert.ok(Math.abs(race.speed-previous-15.4*FIXED_STEP)<1e-10);assert.equal(race.boostPhase,'idle');
 }
});
test('held gas preserves a boost above 350 and smoothly resumes normal top speed during its fade',()=>{
 const race=createRace();race.traffic=[];race.boostLast=Infinity;
 race.speed=300/3.6;race.boostBase=race.speed;race.boostTarget=race.speed*1.3;race.boostPhase='accelerating';
 const gas={...emptyControls(),gas:true};
 for(let i=0;i<100&&race.boostPhase==='accelerating';i++)follow(race,gas);
 assert.equal(race.speed,390/3.6);assert.equal(race.boostPhase,'holding');
 for(let i=0;i<60;i++){follow(race,gas);assert.equal(race.speed,390/3.6);}
 for(let i=0;i<400;i++)follow(race,gas);
 assert.equal(race.speed,MAX_SPEED);assert.equal(race.boostPhase,'idle');
});
