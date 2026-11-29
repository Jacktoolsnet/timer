import {roadHeading} from '../src/lib/race-course.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRace,stepRace,emptyControls,FIXED_STEP,CAR_WIDTH,CAR_GAP,type Traffic} from '../src/lib/race-engine.ts';
import {createTrafficDriver} from '../src/lib/traffic-driver.ts';
import {createTrafficTactics,stepTrafficTactics,safeTrafficLane,laneChangeSpeed} from '../src/lib/traffic-tactics.ts';
function car(id:number,distance:number,offset:number,speed:number):Traffic{
 const driver=createTrafficDriver(8417,id);driver.cruise=driver.target=speed;driver.changeIn=100;
 return {id,distance,offset,target:offset,speed,driver,contact:false,passed:false};
}
test('a faster rival plans an overtake early and checks both sides instead of always turning right',()=>{
 const r=createRace(),fast=car(0,100,0,80),slow=car(1,220,0,35),right=car(2,100,6,80);r.traffic=[fast,slow,right];
 stepTrafficTactics(r,fast,80,FIXED_STEP);
 assert.equal(fast.tactics!.intent,'overtake');assert.equal(fast.tactics!.lane,-6);assert.equal(fast.tactics!.passing,slow.id);
 assert.equal(fast.offset,0,'a decision does not teleport the car');
});
test('rivals can plan to pass the player, without merging straight into the player lane',()=>{
 const r=createRace(),fast=car(0,0,0,80);r.distance=120;r.offset=0;r.speed=35;r.traffic=[fast];
 stepTrafficTactics(r,fast,80,FIXED_STEP);
 assert.equal(fast.tactics!.intent,'overtake');assert.equal(fast.tactics!.passing,'player');assert.equal(Math.abs(fast.tactics!.lane),6);
 assert.equal(safeTrafficLane(r,fast,0,80),false);
});
test('an occupied lane, approaching player and reserved lane changes prevent unsafe manoeuvres',()=>{
 const r=createRace(),fast=car(0,150,0,80),slow=car(1,200,0,30),left=car(2,150,-6,80);r.distance=90;r.offset=6;r.speed=90;r.traffic=[fast,slow,left];
 stepTrafficTactics(r,fast,80,FIXED_STEP);assert.equal(fast.tactics!.lane,0);
 const before=fast.distance;stepRace(r,emptyControls(),FIXED_STEP);assert.ok(fast.distance-before<=30*FIXED_STEP+.001);
 const reservation=car(3,155,6,80);reservation.target=0;r.traffic=[fast,reservation];r.offset=-6;r.distance=0;
 assert.equal(safeTrafficLane(r,fast,6,80),false);
 assert.equal(safeTrafficLane(r,fast,-12,80),false);
});
test('a passed rival is cleared before a smooth return to the original lane',()=>{
 const r=createRace(),fast=car(0,250,-6,80),slow=car(1,200,0,35);r.traffic=[fast,slow];
 fast.tactics=createTrafficTactics(fast,8417);Object.assign(fast.tactics,{home:0,lane:-6,passing:1,intent:'overtake'});
 stepTrafficTactics(r,fast,80,FIXED_STEP);assert.equal(fast.tactics!.intent,'return');assert.equal(fast.tactics!.lane,0);assert.equal(fast.offset,-6);
 slow.distance=240;fast.offset=-6;fast.tactics.lane=-6;fast.tactics.cooldown=0;
 stepTrafficTactics(r,fast,80,FIXED_STEP);assert.equal(fast.tactics!.lane,-6,'do not cut across the freshly passed car');
});
test('free-road positioning is seeded, occasional, bounded and different between drivers',()=>{
 const simulate=(seed:number)=>{
  const r=createRace(seed),c=car(0,100,0,60);r.traffic=[c];const moves:number[]=[];let previous=0;
  for(let i=0;i<3600;i++){
   stepTrafficTactics(r,c,60,FIXED_STEP);const old=c.offset;c.offset+=Math.sign(c.target-c.offset)*Math.min(Math.abs(c.target-c.offset),laneChangeSpeed(c)*FIXED_STEP);
   assert.ok(Math.abs(c.offset)<=6);assert.ok(Math.abs(c.offset-old)<=2.5*FIXED_STEP+1e-8);
   if(c.tactics!.lane!==previous){moves.push(i);previous=c.tactics!.lane;}
  }
  return moves;
 };
 const a=simulate(8417);assert.deepEqual(a,simulate(8417));assert.notDeepEqual(a,simulate(12345));assert.ok(a.length>0&&a.length<8);for(let i=1;i<a.length;i++)assert.ok(a[i]-a[i-1]>300);
});
test('integrated rivals really move sideways and overtake one another without overlapping',()=>{
 const r=createRace(),fast=car(0,100,0,80),slow=car(1,240,0,32);r.traffic=[fast,slow];let moved=false,passed=false;
 for(let i=0;i<720;i++){
  stepRace(r,emptyControls(),FIXED_STEP);moved ||= Math.abs(fast.offset)>3;
  passed ||= fast.distance>slow.distance+CAR_GAP;
  assert.ok(Math.abs(fast.distance-slow.distance)>=CAR_GAP||Math.abs(fast.offset-slow.offset)>=CAR_WIDTH);
 }
 assert.ok(moved);assert.ok(passed);
});
test('the entire field remains mutually solid through lane changes, boosts and recycling',()=>{
 for(const moving of [false,true])for(let seed=1;seed<=8;seed++){
  const r=createRace(seed);
  for(let i=0;i<7200;i++){
   const target=roadHeading(r.distance+18)+Math.atan(-r.offset/25);
   stepRace(r,{gas:moving,brake:false,left:moving&&r.heading>target+.004,right:moving&&r.heading<target-.004},FIXED_STEP);
   for(let a=0;a<r.traffic.length;a++)for(let b=a+1;b<r.traffic.length;b++){
    const x=r.traffic[a],y=r.traffic[b];
    assert.ok(Math.abs(x.distance-y.distance)>=CAR_GAP-.001||Math.abs(x.offset-y.offset)>=CAR_WIDTH-.001,`overlap in seed ${seed}, frame ${i}`);
   }
  }
 }
});
test('a faster rival actually passes the moving player on a free neighbouring lane',()=>{
 const r=createRace(),fast=car(0,50,0,85);r.distance=190;r.speed=35;r.traffic=[fast];let passed=false;
 // Follow the road at a steady player pace, rather than parking on a guardrail.
 for(let i=0;i<900&&!passed;i++){
  const target=roadHeading(r.distance+15)+Math.atan(-r.offset/22);
  stepRace(r,{...emptyControls(),left:r.heading>target+.003,right:r.heading<target-.003},FIXED_STEP);
  passed=fast.distance>r.distance+CAR_GAP;
  assert.ok(Math.abs(fast.distance-r.distance)>=CAR_GAP-.001||Math.abs(fast.offset-r.offset)>=CAR_WIDTH-.001);
 }
 assert.ok(passed);assert.equal(r.feedback,'');
});
