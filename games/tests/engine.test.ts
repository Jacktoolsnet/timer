import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRace,stepRace,emptyControls,steeringGain,MAX_SPEED,FIXED_STEP,roadAt,roadHeading,PLAYER_LIMIT} from '../src/lib/race-engine.ts';
import {LATERAL_GRIP} from '../src/lib/race-handling.ts';
import {recommendedSpeed} from '../src/lib/driving-guide.ts';
import {BRAKE_DECELERATION} from '../src/lib/race-engine.ts';
function drive(seconds:number,input={...emptyControls(),gas:true}){const race=createRace();for(let i=0;i<seconds/FIXED_STEP;i++)stepRace(race,input,FIXED_STEP);return race;}
test('starts stationary and accelerates within speed limit',()=>{const r=drive(3);assert.ok(r.speed>30);assert.ok(r.distance>40);assert.ok(r.speed<=MAX_SPEED);});
test('braking stops the car before reverse can engage',()=>{const r=drive(3);while(r.speed>0)stepRace(r,{...emptyControls(),brake:true},FIXED_STEP);assert.equal(r.speed,0);assert.ok(!r.reversing);});
test('stronger full brake stops from 350 km/h in roughly two seconds without reversing or requiring a collision',()=>{
 assert.ok(BRAKE_DECELERATION/38.6>1.2&&BRAKE_DECELERATION/38.6<1.3);
 const race=createRace();race.traffic=[];race.boostLast=Infinity;race.speed=MAX_SPEED;
 for(let i=0;i<126;i++)stepRace(race,{...emptyControls(),brake:true},FIXED_STEP);
 assert.equal(race.speed,0);assert.equal(race.rail,0);assert.ok(race.distance>85&&race.distance<105);
 stepRace(race,{...emptyControls(),brake:true},FIXED_STEP);assert.equal(race.speed,0);
});
test('analog braking scales the stronger deceleration and still overrides throttle and cancels boost',()=>{
 for(const pressure of [.25,.5,1]){
  const race=createRace();race.traffic=[];race.speed=80;
  race.boostPhase='holding';race.boostTime=1;race.boostTarget=104;race.boostBase=80;
  stepRace(race,{...emptyControls(),throttle:1,braking:pressure},FIXED_STEP);
  assert.ok(Math.abs(race.speed-(80-BRAKE_DECELERATION*pressure*FIXED_STEP))<1e-10);
  assert.equal(race.boostPhase,'idle');
 }
});
test('steering moves in the expected direction and stays bounded',()=>{const left=drive(1,{...emptyControls(),gas:true,left:true}),right=drive(1,{...emptyControls(),gas:true,right:true});assert.ok(left.offset<0);assert.ok(right.offset>0);assert.ok(Math.abs(drive(30,{...emptyControls(),gas:true,left:true}).offset)<=13);});
test('traffic and road simulation are repeatable and finite',()=>{assert.deepEqual(drive(80),drive(80));const r=drive(80);assert.equal(r.traffic.length,9);assert.ok(r.traffic.every(c=>Number.isFinite(c.distance)&&Math.abs(c.offset)<=6));for(const s of [0,100,1000,1e8])assert.ok(Number.isFinite(roadAt(s).x));});
test('swept collision reduces speed and reports contact',()=>{const r=createRace();r.speed=70;r.traffic[0].distance=3;r.traffic[0].offset=0;r.traffic[0].target=0;stepRace(r,{...emptyControls(),gas:true},FIXED_STEP);assert.ok(r.speed<40);assert.equal(r.feedback,'hit');});
test('passing in a free lane increments overtakes once',()=>{const r=createRace();r.speed=70;r.traffic[0].distance=-5.1;r.traffic[0].offset=6;stepRace(r,emptyControls(),FIXED_STEP);assert.equal(r.overtakes,1);stepRace(r,emptyControls(),FIXED_STEP);assert.equal(r.overtakes,1);});
test('tab stall dt is bounded and restart is clean',()=>{const r=createRace();stepRace(r,{...emptyControls(),gas:true},100);assert.ok(r.elapsed<=.05);assert.deepEqual(createRace(),createRace());assert.equal(createRace().distance,0);});

test('waiting traffic recycles within the visible world instead of running away',()=>{const r=createRace();for(let i=0;i<600/FIXED_STEP;i++)stepRace(r,emptyControls(),FIXED_STEP);assert.equal(r.distance,0);assert.equal(r.speed,0);assert.ok(r.traffic.every(car=>car.distance<=1102&&car.distance>=0));});

 test('steering at rest never moves the car, even off-centre on a bend',()=>{
  for(const direction of ['left','right'] as const){
   const r=createRace();r.distance=385;r.offset=4;
   const input={...emptyControls(),[direction]:true};
   for(let i=0;i<180;i++)stepRace(r,input,FIXED_STEP);
   assert.equal(r.speed,0);assert.equal(r.distance,385);assert.equal(r.offset,4);
  }
 });
 test('steering after braking to a complete stop keeps the final position',()=>{
  const r=drive(2);
  while(r.speed>0)stepRace(r,{...emptyControls(),brake:true,right:true},FIXED_STEP);
  assert.equal(r.speed,0);const stopped={distance:r.distance,offset:r.offset};
  for(let i=0;i<180;i++)stepRace(r,{...emptyControls(),left:true},FIXED_STEP);
  assert.equal(r.distance,stopped.distance);assert.equal(r.offset,stopped.offset);
 });
 test('slow rolling steering increases smoothly instead of jumping from rest',()=>{
  const still=createRace(),slow=createRace(),faster=createRace();slow.speed=1;faster.speed=5;
  for(const r of [still,slow,faster])stepRace(r,{...emptyControls(),right:true},FIXED_STEP);
  assert.equal(still.offset,0);assert.ok(slow.offset>0);assert.ok(faster.offset>slow.offset);
 });

test('without steering curves lead to the solid rail, not automatic cornering',()=>{
 const r=createRace();r.traffic=[];const heading=r.heading;let touched=false;
 for(let i=0;i<20/FIXED_STEP;i++){
  stepRace(r,{...emptyControls(),gas:true},FIXED_STEP);
  if(r.rail)touched=true;
  if(!touched)assert.equal(r.heading,heading);
  assert.ok(Math.abs(r.offset)<=PLAYER_LIMIT);
 }
 assert.ok(touched,'curves must require active steering');assert.ok(r.speed<65);
});
test('without steering the car follows a straight world-space line, not the road',()=>{
 const r=createRace();r.traffic=[];r.speed=35;
 const startX=roadAt(r.distance).x+r.offset,startZ=r.distance,heading=r.heading;
 for(let i=0;i<3/FIXED_STEP;i++)stepRace(r,emptyControls(),FIXED_STEP);
 const expectedX=startX+(r.distance-startZ)*Math.tan(heading);
 assert.ok(Math.abs(roadAt(r.distance).x+r.offset-expectedX)<1e-10);
});
test('active steering at the guide speed can follow the road instead of merely sliding sideways',()=>{
 const r=createRace();r.traffic=[];let maxOffset=0;
 for(let i=0;i<25/FIXED_STEP;i++){
  const target=roadHeading(r.distance+18)+Math.atan(-r.offset/25);
  const speed=recommendedSpeed(r.distance,r.courseSeed);
  stepRace(r,{gas:r.speed<speed-.5,brake:r.speed>speed+.5,left:r.heading>target+.004,right:r.heading<target-.004},FIXED_STEP);
  maxOffset=Math.max(maxOffset,Math.abs(r.offset));
 }
 assert.ok(r.distance>1000);assert.ok(maxOffset<3,'steering should let a driver stay on the road');
});
test('the car can pull away from rest beside a rail and steer back towards the track',()=>{
 const r=createRace();r.traffic=[];r.offset=PLAYER_LIMIT;r.heading=roadHeading(0);
 for(let i=0;i<5/FIXED_STEP;i++)stepRace(r,{...emptyControls(),gas:true,left:true},FIXED_STEP);
 assert.ok(r.speed>0);assert.ok(r.distance>0);assert.ok(r.offset<PLAYER_LIMIT-1,'the rail must not trap a stopped car');
});


test('top speed is exactly 350 km/h, with physics still using metres per second',()=>{
 assert.equal(MAX_SPEED*3.6,350);
 const race=createRace();race.traffic=[];race.speed=MAX_SPEED-1;
 for(let i=0;i<15;i++){stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);assert.ok(race.speed<=MAX_SPEED);}
 assert.equal(race.speed,MAX_SPEED);
});


test('low-speed steering is stronger and smoothly returns to the unchanged high-speed tuning',()=>{
 assert.equal(steeringGain(0),5);
 let previous=5;
 for(let speed=0;speed<=MAX_SPEED;speed+=.1){
  const gain=steeringGain(speed);assert.ok(gain<=previous&&gain>=1&&gain<=5);previous=gain;
 }
 assert.ok(steeringGain(50/3.6)>3);
 for(const speed of [180/3.6,250/3.6,MAX_SPEED])assert.equal(steeringGain(speed),1);
 assert.ok(Math.abs(steeringGain(50-.001)-steeringGain(50+.001))<1e-7);
});
test('actual turning per metre is stronger at low speed in both directions, with no pivot at rest',()=>{
 for(const direction of [-1,1]){
  let slowCurvature=0,fastCurvature=0;
  for(const speed of [0,5,20,60,MAX_SPEED]){
   const race=createRace();race.traffic=[];race.speed=speed;race.heading=0;race.steering=direction;
   stepRace(race,{...emptyControls(),left:direction<0,right:direction>0},FIXED_STEP);
   if(speed===0){assert.equal(race.heading,0);assert.equal(race.distance,0);assert.equal(race.offset,0);continue;}
   const curvature=Math.abs(race.heading)/(race.speed*FIXED_STEP);
   assert.ok(Math.abs(curvature-Math.min(.0045*steeringGain(race.speed),LATERAL_GRIP/race.speed**2))<1e-12);
   if(speed===5)slowCurvature=curvature;if(speed===60)fastCurvature=curvature;
  }
  assert.ok(slowCurvature>fastCurvature*4);
 }
});


test('optional hold-speed preserves the exact speed, including maximum speed',()=>{
 for(const speed of [0,5,20,50,MAX_SPEED]){
  const race=createRace();race.traffic=[];race.speed=speed;
  for(let i=0;i<60;i++){
   stepRace(race,{...emptyControls(),holdSpeed:true},FIXED_STEP);
   assert.equal(race.rail,0);assert.equal(race.speed,speed);
  }
 }
 const race=createRace();race.traffic=[];
 for(let i=0;i<120;i++)stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);
 const attained=race.speed;
 for(let i=0;i<120;i++){stepRace(race,{...emptyControls(),holdSpeed:true},FIXED_STEP);assert.equal(race.speed,attained);}
});
test('optional hold-speed also works while steering, while braking takes priority over gas',()=>{
 const race=createRace();race.traffic=[];race.speed=12;
 for(let i=0;i<30;i++){stepRace(race,{...emptyControls(),left:true,holdSpeed:true},FIXED_STEP);assert.equal(race.speed,12);}
 const brake=createRace(),both=createRace();brake.traffic=[];both.traffic=[];brake.speed=both.speed=30;
 stepRace(brake,{...emptyControls(),brake:true},FIXED_STEP);
 stepRace(both,{...emptyControls(),gas:true,brake:true},FIXED_STEP);
 assert.ok(brake.speed<30);assert.equal(brake.speed,both.speed);
});

test('default lift-off slows smoothly to rest; hold-speed can be changed without a speed jump',()=>{
 const r=createRace();r.traffic=[];r.speed=20;r.boostLast=Infinity;
 for(let i=0;i<60;i++)stepRace(r,emptyControls(),FIXED_STEP);
 assert.ok(Math.abs(r.speed-16)<1e-8);
 const held=r.speed;for(let i=0;i<60;i++)stepRace(r,{...emptyControls(),holdSpeed:true},FIXED_STEP);assert.equal(r.speed,held);
 stepRace(r,emptyControls(),FIXED_STEP);assert.ok(r.speed<held);assert.ok(held-r.speed<.1);
 for(let i=0;i<400;i++)stepRace(r,emptyControls(),FIXED_STEP);assert.equal(r.speed,0);
 stepRace(r,{...emptyControls(),holdSpeed:true,brake:true,gas:true},FIXED_STEP);assert.equal(r.speed,0);
 stepRace(r,{...emptyControls(),throttle:.5},FIXED_STEP);assert.ok(r.speed>0);
});
