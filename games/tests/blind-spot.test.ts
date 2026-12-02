import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blindSpots,blindSpotLit} from '../src/lib/blind-spot.ts';
import {circuitFrame,circuitPoint,CIRCUIT_LENGTH} from '../src/lib/circuit-course.ts';
import {roadAt,roadHeading} from '../src/lib/race-engine.ts';
const straight=(distance:number,offset:number)=>({x:offset,y:0,z:distance});
const player={distance:100,offset:0,heading:0};
test('independent left/right side-rear zones; not straight behind or far ahead/back',()=>{
 assert.deepEqual(blindSpots(player,[{distance:95,offset:-6}],straight),{left:true,right:false});
 assert.deepEqual(blindSpots(player,[{distance:100,offset:6}],straight),{left:false,right:true});
 assert.deepEqual(blindSpots(player,[{distance:94,offset:-6},{distance:102,offset:6}],straight),{left:true,right:true});
 for(const [distance,offset] of [[95,0],[120,6],[80,-6],[100,12]])assert.deepEqual(blindSpots(player,[{distance,offset}],straight),{left:false,right:false});
 assert.deepEqual(blindSpots(player,[],straight),{left:false,right:false});
});
test('warning clears as a rival finishes passing, independent of speed or reverse gear',()=>{
 for(const distance of [90,95,100,103])assert.equal(blindSpots(player,[{distance,offset:6}],straight).right,true);
 assert.equal(blindSpots(player,[{distance:104,offset:6}],straight).right,false);
 const reversedFacing={...player,heading:Math.PI};
 assert.equal(blindSpots(reversedFacing,[{distance:105,offset:6}],straight).left,true);
});
test('endless zones follow the real road and heading through bends and hills',()=>{
 for(const distance of [300,1400,2500,5000]){
  const seed=8417,p={distance,offset:0,heading:roadHeading(distance,seed)};
  const point=(s:number,o:number)=>{const r=roadAt(s,seed);return {x:r.x+o,y:r.y,z:s};};
  for(const side of [-1,1])assert.equal(blindSpots(p,[{distance:distance-4,offset:side*6}],point)[side<0?'left':'right'],true);
 }
});
test('circuit zones follow bends and lap seams, not nearby different track legs',()=>{
 for(const distance of [2,600,1480,2300,CIRCUIT_LENGTH*2+2]){
  const p={distance,offset:0,heading:circuitFrame(distance).heading};
  const rear=((distance-4)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH;
  assert.equal(blindSpots(p,[{distance:rear,offset:6}],circuitPoint,CIRCUIT_LENGTH).right,true);
 }
 const overlappingLeg=()=>({x:6,y:0,z:98});
 assert.deepEqual(blindSpots(player,[{distance:500,offset:6}],s=>s===100?straight(100,0):overlappingLeg(),CIRCUIT_LENGTH),{left:false,right:false});
 assert.deepEqual(blindSpots(player,[{distance:98,offset:6}],(s,o)=>({...straight(s,o),y:s===100?0:8})),{left:false,right:false});
});
test('blink uses simulation time, resets cleanly, and reduced motion is steady',()=>{
 for(const t of [0,.1,.5,1,10])assert.equal(blindSpotLit(true,t),true);
 for(const t of [.3,.49,.8])assert.equal(blindSpotLit(true,t),false);
 for(const t of [0,.3,100]){assert.equal(blindSpotLit(false,t,true),false);assert.equal(blindSpotLit(true,t,true),true);}
});

test('cockpit mirrors no longer carry duplicate blind-spot lamps',async()=>{
 const {createCarWorkshop}=await import('../src/lib/race-car.ts');const driver=createCarWorkshop().cockpit();
 assert.equal(driver.mirrors.length,2);
 for(const side of ['left','right'])assert.equal(driver.group.getObjectByName(side+'-blind-spot-warning'),undefined);
});
