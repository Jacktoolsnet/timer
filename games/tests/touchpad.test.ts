import {test} from 'node:test';
import assert from 'node:assert/strict';
import {touchpadControls,touchpadPosition} from '../src/lib/race-touchpad.ts';
import {createRace,stepRace,emptyControls} from '../src/lib/race-engine.ts';
import {mergeDriving} from '../src/lib/race-gamepad.ts';
import {createCircuitRun,stepCircuitRun} from '../src/lib/circuit-run.ts';
import {touchpadCopy} from '../src/lib/touchpad-copy.ts';

test('all four touchpad diagonals independently reach full steering and full pedals',()=>{
 for(const x of [-1,1])for(const y of [-1,1]){
  const c=touchpadControls(x,y);assert.equal(c.steer,x);assert.equal(c.throttle,y<0?1:0);assert.equal(c.braking,y>0?1:0);
  assert.equal(c.left,x<0);assert.equal(c.right,x>0);assert.equal(c.gas,y<0);assert.equal(c.brake,y>0);
 }
});
test('quiet centre, gradual fine steering, independent gas/brake, and finite saturation',()=>{
 for(const x of [-.12,0,.12])for(const y of [-.12,0,.12]){
  const c=touchpadControls(x,y);assert.equal(c.steer,0);assert.equal(c.throttle,0);assert.equal(c.braking,0);
 }
 let steer=0,pedal=0;
 for(let x=.13;x<=1;x+=.01){const c=touchpadControls(x,-x);assert.ok(c.steer!>steer&&c.steer!<=1);assert.ok(c.throttle!>pedal&&c.throttle!<=1);steer=c.steer!;pedal=c.throttle!;}
 assert.ok(touchpadControls(.5,0).steer!<.5,'finer steering near the middle');
 assert.equal(touchpadControls(100,-100).throttle,1);
 for(const bad of [NaN,Infinity,-Infinity]){const c=touchpadControls(bad,bad);assert.equal(c.steer,0);assert.equal(c.throttle,0);assert.equal(c.braking,0);}
});
test('pad screen coordinates respect offsets and independent rectangular travel',()=>{
 const rect={left:20,top:50,width:200,height:160};
 assert.deepEqual(touchpadPosition(120,130,rect),{x:0,y:0});
 assert.deepEqual(touchpadPosition(20,50,rect),{x:-1,y:-1});
 assert.deepEqual(touchpadPosition(220,210,rect),{x:1,y:1});
 assert.deepEqual(touchpadPosition(-1000,1000,rect),{x:-1,y:1});
 assert.deepEqual(touchpadPosition(10,20,{left:0,top:0,width:0,height:0}),{x:0,y:0});
});
test('touch remains analog when merged with keyboard, whose active axes keep precedence',()=>{
 const touch=touchpadControls(.6,-.7),merged=mergeDriving(emptyControls(),touch);
 assert.equal(merged.steer,touch.steer);assert.equal(merged.throttle,touch.throttle);
 const key=mergeDriving({...emptyControls(),left:true},touch);assert.equal(key.steer,-1);assert.equal(key.throttle,touch.throttle);
 const brake=mergeDriving({...emptyControls(),brake:true},touch);assert.equal(brake.braking,1);
});
test('all four languages describe the same touchpad without missing labels',()=>{
 for(const c of Object.values(touchpadCopy)){assert.deepEqual(Object.keys(c).sort(),Object.keys(touchpadCopy.en).sort());assert.ok(Object.values(c).every(text=>text.length>2));}
});

test('enlarging the reference pad never requires more than 60 pixels for full lock and throttle',()=>{
 for(const size of [224,280,400]){
  const rect={left:10,top:20,width:size,height:size/1.12},x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  const full=touchpadPosition(x-60,y-60,rect);assert.ok(Math.abs(full.x+1)<1e-12&&Math.abs(full.y+1)<1e-12);
  assert.deepEqual(touchpadPosition(x+size,y+size,rect),{x:1,y:1});
 }
 assert.ok(Math.abs(touchpadControls(.56,0).steer!-.5)<1e-12,'linear response, no additional softened steering curve');
});


test('full thumb deflection has exactly the same handling as arrow keys in both modes and vehicles',()=>{
 for(const vehicleId of ['future-racer','future-bike'] as const)for(const kmh of [30,250])for(const direction of [-1,1]){
  const finger=mergeDriving(emptyControls(),touchpadControls(direction*3,-3));
  const keys=mergeDriving({...emptyControls(),gas:true,left:direction<0,right:direction>0},emptyControls());
  assert.deepEqual(finger,keys);
  const a=createRace(42),b=createRace(42);
  for(const race of [a,b]){race.vehicleId=vehicleId;race.speed=kmh/3.6;race.traffic=[];}
  for(let i=0;i<30;i++){stepRace(a,finger,1/60);stepRace(b,keys,1/60);}
  assert.deepEqual(a,b,'identical endless steering, grip, speed and position');
  const ca=createCircuitRun(),cb=createCircuitRun();
  for(const run of [ca,cb]){run.phase='racing';run.cars=[run.player];run.player.vehicleId=vehicleId;run.player.speed=kmh/3.6;}
  for(let i=0;i<30;i++){stepCircuitRun(ca,finger,1/60);stepCircuitRun(cb,keys,1/60);}
  assert.deepEqual(ca,cb,'identical circuit steering, grip, speed and position');
 }
});
