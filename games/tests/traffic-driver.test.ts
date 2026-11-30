import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrafficDriver,stepTrafficDriver} from '../src/lib/traffic-driver.ts';
import {createRace,stepRace,emptyControls,FIXED_STEP,CAR_WIDTH} from '../src/lib/race-engine.ts';

test('the initial field has three distinct, seeded pace classes with a wide speed spread',()=>{
 const race=createRace(8417),speeds=race.traffic.map(car=>car.speed*3.6);
 assert.ok(Math.max(...speeds)-Math.min(...speeds)>100);
 assert.equal(new Set(race.traffic.map(car=>car.driver!.style)).size,3);
 assert.equal(new Set(race.traffic.map(car=>car.driver!.changeIn)).size,9);
 assert.deepEqual(createRace(8417),race);assert.notDeepEqual(createRace(8418).traffic,race.traffic);
});
test('drivers change pace independently and smoothly while staying within sensible bounds',()=>{
 for(let id=0;id<9;id++){
  const driver=createTrafficDriver(8417,id),copy=createTrafficDriver(8417,id);
  let speed=driver.cruise,mirror=speed,min=speed,max=speed,changes=0,previousTarget=driver.target;
  for(let i=0;i<3600;i++){
   const old=speed;speed=stepTrafficDriver(driver,speed,FIXED_STEP);mirror=stepTrafficDriver(copy,mirror,FIXED_STEP);
   assert.equal(speed,mirror);assert.ok(Math.abs(speed-old)<=6.2*FIXED_STEP+1e-10);
   assert.ok(speed>=90/3.6&&speed<=350/3.6);
   if(driver.target!==previousTarget){changes++;previousTarget=driver.target;}
   min=Math.min(min,speed);max=Math.max(max,speed);
  }
  assert.ok(changes>=6);assert.ok((max-min)*3.6>20);
  const before=structuredClone(driver);assert.equal(stepTrafficDriver(driver,speed,0),speed);assert.deepEqual(driver,before);
 }
});
test('actual opponent motion changes over time, not only an unused target value',()=>{
 const race=createRace(),car=race.traffic[0];race.traffic=[car];
 car.distance=100;car.offset=car.target=6;car.boost={boostPhase:'idle',boostTime:0,boostBase:0,boostTarget:0,speed:car.speed,last:1e9};
 const speeds:number[]=[];
 for(let i=0;i<720;i++){
  const before=car.distance;stepRace(race,emptyControls(),FIXED_STEP);
  speeds.push((car.distance-before)/FIXED_STEP);
 }
 assert.ok(Math.max(...speeds)-Math.min(...speeds)>1);
 assert.ok(Math.abs(car.offset)<=6);
});
test('faster drivers look ahead and do not swerve into a closing player',()=>{
 const race=createRace(),fast=race.traffic[0],slow=race.traffic[1];
 race.distance=90;race.offset=6;race.speed=90;
 fast.distance=150;fast.offset=fast.target=0;fast.speed=80;fast.driver=undefined;
 slow.distance=195;slow.offset=slow.target=0;slow.speed=30;slow.driver=undefined;
 race.traffic=[fast,slow];
 const before=fast.distance;stepRace(race,emptyControls(),FIXED_STEP);
 assert.ok(fast.distance-before<=30*FIXED_STEP);
 assert.equal(fast.target,0,'target lane is unsafe with a fast player closing from behind');
 assert.ok(Math.abs(fast.offset-slow.offset)<CAR_WIDTH);
});
test('endless mode keeps slower traffic but raises sporty/fast cruising and recovery acceleration',()=>{
 const race=createRace();
 for(const car of race.traffic){
  const d=car.driver!,kmh=d.cruise*3.6;
  if(d.style==='steady')assert.ok(kmh>=110&&kmh<=165);
  if(d.style==='sporty'){assert.ok(kmh>=205&&kmh<=270);assert.ok(d.acceleration>=4);}
  if(d.style==='fast'){assert.ok(kmh>=290&&kmh<=335);assert.ok(d.acceleration>=6);}
 }
});
