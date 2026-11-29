import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRace,stepRace,emptyControls,roadHeading,PLAYER_LIMIT,CAR_GAP,CAR_WIDTH,FIXED_STEP,MAX_SPEED,sweepCar,type Race} from '../src/lib/race-engine.ts';
function traffic(distance:number,offset=0,speed=14){return {id:0,distance,offset,target:offset,speed,passed:false,contact:false};}
function driveCentre(r:Race,offset=0){const target=roadHeading(r.distance+12)+Math.atan((offset-r.offset)/15);return {gas:true,brake:false,left:r.heading>target+.004,right:r.heading<target-.004};}
test('steering settles smoothly, centres on release and still works visually at rest',()=>{
 const r=createRace();r.traffic=[];stepRace(r,{...emptyControls(),right:true},FIXED_STEP);
 assert.ok(r.steering>0&&r.steering<.3);assert.equal(r.offset,0);
 for(let i=0;i<30;i++)stepRace(r,{...emptyControls(),right:true},FIXED_STEP);
 assert.ok(r.steering>.98);const before=r.steering;stepRace(r,emptyControls(),FIXED_STEP);assert.ok(r.steering>0&&r.steering<before);
});
test('rails contain the entire car and slow repeated grinding on either side',()=>{
 for(const direction of [-1,1]){
  const r=createRace();r.traffic=[];r.speed=65;r.offset=direction*(PLAYER_LIMIT-.01);r.heading=roadHeading(0)+direction*.2;
  stepRace(r,{...emptyControls(),gas:true,left:direction<0,right:direction>0},FIXED_STEP);
  assert.equal(r.rail,direction);assert.ok(r.speed<50);assert.equal(r.feedback,'rail');
  for(let i=0;i<600;i++){stepRace(r,{...emptyControls(),gas:true,left:direction<0,right:direction>0},FIXED_STEP);assert.ok(Math.abs(r.offset)<=PLAYER_LIMIT);if(r.rail)assert.ok(r.speed<=MAX_SPEED*.45);}
 }
});
test('holding full throttle behind a solid car cannot pass through it',()=>{
 const r=createRace();r.speed=70;r.traffic=[traffic(9)];let contact=false;
 for(let i=0;i<360;i++){
  stepRace(r,driveCentre(r),FIXED_STEP);contact ||= r.feedback==='hit';
  assert.ok(r.distance<=r.traffic[0].distance-CAR_GAP+1e-8,'a car must remain an obstacle even during cooldown');
 }
 assert.ok(contact);assert.equal(r.overtakes,0);assert.ok(r.speed<25);
});
test('overtaking requires steering clear of the car and succeeds on either side',()=>{
 for(const side of [-1,1]){
  const r=createRace();r.speed=65;r.traffic=[traffic(9,0,13)];
  for(let i=0;i<180;i++)stepRace(r,driveCentre(r),FIXED_STEP);
  assert.equal(r.overtakes,0);
  for(let i=0;i<1200&&r.overtakes===0;i++)stepRace(r,driveCentre(r,side*4.5),FIXED_STEP);
  assert.equal(r.overtakes,1);assert.ok(Math.abs(r.offset-r.traffic[0].offset)>CAR_WIDTH);
 }
});
test('swept side contact prevents sideways crossing through an opponent',()=>{
 const r=createRace();r.distance=100;r.offset=-3;r.heading=.65;r.speed=40;r.traffic=[traffic(100,0,32)];
 stepRace(r,{...emptyControls(),gas:true,right:true},.05);
 assert.ok(r.offset<=-CAR_WIDTH);assert.ok(r.speed<35);assert.equal(r.feedback,'hit');
});
test('collision cooldown never disables physical separation',()=>{
 const r=createRace();r.speed=80;r.cooldown=10;r.traffic=[traffic(7,0,0)];
 stepRace(r,{...emptyControls(),gas:true},.05);
 assert.ok(r.distance<=r.traffic[0].distance-CAR_GAP);assert.equal(r.speed,0);
});
test('rear traffic brakes instead of pushing through a stopped player',()=>{
 const r=createRace();r.traffic=[traffic(-6,0,55)];
 for(let i=0;i<60;i++){stepRace(r,emptyControls(),FIXED_STEP);if(Math.abs(r.traffic[0].offset)<CAR_WIDTH)assert.ok(r.traffic[0].distance<=-CAR_GAP);assert.equal(r.distance,0);}
});
test('swept box catches front and side crossings, but allows a clear lane',()=>{
 assert.equal(sweepCar(0,-20,0,20)?.axis,'z');assert.equal(sweepCar(-10,0,10,0)?.axis,'x');assert.equal(sweepCar(4,-20,4,20),null);
});

test('long mixed-input runs never penetrate traffic or escape the rails',()=>{
 for(let seed=1;seed<=5;seed++){
  const r=createRace(seed);let rng=seed;
  for(let i=0;i<5000;i++){
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;const input=Math.floor(rng/4294967296*4);
   stepRace(r,{gas:true,brake:false,left:input===0,right:input===1},FIXED_STEP);
   assert.ok(Math.abs(r.offset)<=PLAYER_LIMIT+1e-8);
   for(const car of r.traffic)assert.ok(Math.abs(car.distance-r.distance)>=CAR_GAP-.001||Math.abs(car.offset-r.offset)>=CAR_WIDTH-.001);
  }
 }
});
