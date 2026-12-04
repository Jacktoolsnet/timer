import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stepTrafficBrake,trafficBrakeBrightness} from '../src/lib/traffic-brakes.ts';
import {createRace,stepRace,emptyControls,FIXED_STEP} from '../src/lib/race-engine.ts';
test('mild deceleration lights steadily, heavy braking blinks at two hertz; acceleration/coasting do not trigger',()=>{
 assert.equal(stepTrafficBrake(40,40.1,.1).level,0);
 assert.equal(stepTrafficBrake(40,40,.1).level,0);
 const mild=stepTrafficBrake(40,39.6,.1),hard=stepTrafficBrake(40,39,.1);
 assert.equal(mild.level,1);assert.equal(hard.level,2);
 assert.equal(trafficBrakeBrightness(mild,0),trafficBrakeBrightness(mild,.3));
 assert.ok(trafficBrakeBrightness(hard,0)>trafficBrakeBrightness(hard,.3));
 assert.equal(trafficBrakeBrightness(hard,0),trafficBrakeBrightness(hard,.5));
 assert.equal(trafficBrakeBrightness(hard,.3,true),1.1);
 assert.deepEqual(stepTrafficBrake(40,20,0,hard),hard);
 let released=hard;for(let i=0;i<50;i++)released=stepTrafficBrake(40,40,.01,released);
 assert.equal(released.level,0);
 let lighter=hard;for(let i=0;i<4;i++)lighter=stepTrafficBrake(40,39.6,.1,lighter);assert.equal(lighter.level,1);
});
test('real seeded traffic actually slows and emits independent brake states',()=>{
 const race=createRace(8417);let mild=0,strong=0;
 for(let i=0;i<6000;i++){
  stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);
  for(const car of race.traffic){if(car.brake?.level===1)mild++;if(car.brake?.level===2)strong++;}
 }
 assert.ok(mild>0);assert.ok(strong>0);
});
