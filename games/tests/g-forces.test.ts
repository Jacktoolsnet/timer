import {test} from 'node:test';
import assert from 'node:assert/strict';
import {centeredGColor,signedGReading,emptyGForces,stepGForces,gMeterReading,gLedColor,STANDARD_GRAVITY,G_METER_MAX} from '../src/lib/race-g-forces.ts';
import {createRace,stepRace,emptyControls,FIXED_STEP,BRAKE_DECELERATION} from '../src/lib/race-engine.ts';

test('stationary steering and straight constant-speed travel create no manoeuvre G',()=>{
 for(const speed of [0,20,100])assert.deepEqual(stepGForces(emptyGForces(),speed,.3,speed,.3,FIXED_STEP),emptyGForces());
 assert.deepEqual(stepGForces(emptyGForces(),0,-.2,0,.2,FIXED_STEP),emptyGForces());
 const race=createRace();race.traffic=[];
 for(let i=0;i<120;i++)stepRace(race,{...emptyControls(),right:true,brake:true},FIXED_STEP);
 assert.deepEqual(race.gForces,emptyGForces());
});

test('acceleration and braking measure real longitudinal velocity changes, not pedal position',()=>{
 for(const acceleration of [15.4,-BRAKE_DECELERATION]){
  let g=emptyGForces(),speed=80;
  for(let i=0;i<60;i++){
   const next=speed+acceleration*FIXED_STEP;g=stepGForces(g,speed,.25,next,.25,FIXED_STEP);speed=next;
  }
  assert.ok(Math.abs(g.longitudinal-acceleration/STANDARD_GRAVITY)<.001);
  assert.ok(Math.abs(g.lateral)<1e-12);assert.ok(Math.abs(g.total-Math.abs(g.longitudinal))<1e-12);
 }
 const race=createRace();race.traffic=[];
 for(let i=0;i<60;i++)stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);
 assert.ok(race.gForces.total>1.5&&race.gForces.total<1.6);
 const cruise=createRace();cruise.traffic=[];cruise.speed=350/3.6;
 stepRace(cruise,{...emptyControls(),gas:true},FIXED_STEP);assert.equal(cruise.gForces.total,0);
});

test('lateral G follows actual yaw in both directions and combines with longitudinal load',()=>{
 for(const sign of [-1,1]){
  let g=emptyGForces(),heading=0;const speed=60,yaw=sign*.3;
  for(let i=0;i<60;i++){
   const next=heading+yaw*FIXED_STEP;g=stepGForces(g,speed,heading,speed,next,FIXED_STEP);heading=next;
  }
  assert.ok(Math.abs(g.lateral-sign*18/STANDARD_GRAVITY)<.001);assert.ok(Math.abs(g.longitudinal)<1e-12);
 }
 const combined=stepGForces(emptyGForces(),50,0,51,.01,FIXED_STEP);
 assert.ok(combined.longitudinal>0&&combined.lateral>0);
 assert.ok(Math.abs(combined.total-Math.hypot(combined.longitudinal,combined.lateral))<1e-12);
});

test('impact saturation is bounded, recovers quickly, and restart clears rather than replays telemetry',()=>{
 let g=stepGForces(emptyGForces(),100,0,0,.5,FIXED_STEP);
 assert.ok(Math.abs(g.total-G_METER_MAX)<1e-12,'a heavy impact saturates the meter immediately');
 for(let i=0;i<60;i++)g=stepGForces(g,0,0,0,0,FIXED_STEP);
 assert.equal(gMeterReading(g.total).value,0);
 assert.equal(stepGForces(g,10,0,20,0,0),g);
 assert.ok(Object.values(stepGForces(emptyGForces(),NaN,NaN,Infinity,NaN,FIXED_STEP)).every(Number.isFinite));
 assert.deepEqual(createRace().gForces,emptyGForces());
});

test('G bar has a meaningful zero, proportional segments, numeric value and increasing severity colours',()=>{
 assert.deepEqual(gMeterReading(0),{value:0,label:'0.0 G',segments:0});
 assert.deepEqual(gMeterReading(1.57),{value:1.6,label:'1.6 G',segments:3});
 assert.equal(gMeterReading(4.89).segments,9);assert.equal(gMeterReading(500).label,'5.0 G');
 assert.equal(gMeterReading(NaN).value,0);
 assert.equal(gLedColor(0,0),'#142333');assert.equal(gLedColor(0,9),'#13d8ed');
 assert.equal(gLedColor(4,9),'#ffb957');assert.equal(gLedColor(8,9),'#ff3858');
});

test('signed centered bars have a deadband, finite limits and separate directions',()=>{
 assert.equal(signedGReading(-.01),0);assert.equal(signedGReading(NaN),0);assert.equal(signedGReading(-99),-5);
 for(const value of [-5,0,5])assert.equal(centeredGColor(4,value),'#809aaa');
 assert.equal(centeredGColor(5,.1),'#13d8ed');assert.equal(centeredGColor(3,.1),'#142333');
 assert.equal(centeredGColor(3,-.1),'#13d8ed');assert.equal(centeredGColor(5,-.1),'#142333');
 assert.equal(centeredGColor(0,-5),'#ff3858');assert.equal(centeredGColor(8,5),'#ff3858');
 assert.equal(centeredGColor(8,2,2),'#ff3858');assert.equal(centeredGColor(8,2,5),'#142333');
});
