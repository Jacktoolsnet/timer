import {Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vehicleProfile,bikeLean,trafficVehicle,contactWidth,contactLength} from '../src/lib/race-vehicle.ts';
import {validVehicle} from '../src/lib/vehicle-selection.ts';
import {createRace,stepRace,emptyControls,sweepCar,MAX_SPEED} from '../src/lib/race-engine.ts';
import {createCircuitRun} from '../src/lib/circuit-run.ts';
import {moveCircuitCar} from '../src/lib/circuit-motion.ts';
import {createCarWorkshop} from '../src/lib/race-car.ts';
test('bike has finite bank-relative lean, neutral at rest, and a mixed traffic roster',()=>{
 for(const x of [-10,-1,0,1,10]){assert.equal(bikeLean(0,x),0);assert.ok(Math.abs(bikeLean(100,x))<=.64);assert.ok(Math.abs(bikeLean(100,x)+bikeLean(100,-x))<1e-12);}
 assert.equal(bikeLean(NaN,1),0);assert.equal(bikeLean(100,NaN),0);
 const ids=Array.from({length:9},(_,i)=>trafficVehicle(i));assert.equal(ids.filter(id=>id==='future-bike').length,3);
 assert.equal(validVehicle('future-bike'),'future-bike');assert.equal(validVehicle('unknown'),'future-racer');
});
test('bike uses identical acceleration in both modes and the same maximum',()=>{
 const car=createRace(),bike=createRace();bike.vehicleId='future-bike';car.traffic=[];bike.traffic=[];
 for(let i=0;i<60;i++){stepRace(car,{...emptyControls(),gas:true},1/60);stepRace(bike,{...emptyControls(),gas:true},1/60);}
 assert.equal(bike.speed,car.speed);assert.equal(vehicleProfile().steering,1);
 const a=createCircuitRun().player,b=createCircuitRun().player;b.vehicleId='future-bike';
 for(let i=0;i<30;i++){moveCircuitCar(a,{...emptyControls(),gas:true},1/60);moveCircuitCar(b,{...emptyControls(),gas:true},1/60);}
 assert.equal(b.speed,a.speed);
 const capped=createRace();capped.vehicleId='future-bike';capped.traffic=[];capped.speed=MAX_SPEED;stepRace(capped,{...emptyControls(),gas:true},1/60);assert.equal(capped.speed,MAX_SPEED);
 b.speed=MAX_SPEED;moveCircuitCar(b,{...emptyControls(),gas:true},1/60);assert.equal(b.speed,MAX_SPEED);
});
test('car and bike have identical free-road dynamics through throttle, steering, braking and coasting',()=>{
 const carProfile=vehicleProfile(),bikeProfile=vehicleProfile('future-bike');
 for(const field of ['acceleration','steering','response'] as const)assert.equal(bikeProfile[field],carProfile[field],field);
 const car=createRace(),bike=createRace();bike.vehicleId='future-bike';car.traffic=[];bike.traffic=[];
 const a=createCircuitRun().player,b=createCircuitRun().player;b.vehicleId='future-bike';
 for(let frame=0;frame<240;frame++){
  const input={...emptyControls(),gas:frame<100||frame>=180,brake:frame>=100&&frame<140,steer:frame<60?0:frame<100?.08:frame<140?-.08:0};
  stepRace(car,input,1/60);stepRace(bike,input,1/60);moveCircuitCar(a,input,1/60);moveCircuitCar(b,input,1/60);
  for(const field of ['speed','steering','heading','distance','offset'] as const){
   assert.equal(bike[field],car[field],'endless '+field+' at '+frame);
   assert.equal(b[field],a[field],'circuit '+field+' at '+frame);
  }
  assert.deepEqual(bike.gForces,car.gForces);
 }
 assert.equal(car.rail,0);assert.ok(Math.abs(a.offset)<8.6,'comparison stays clear of differently sized collision envelopes');
});
test('swept collisions use actual widths and lengths for bikes and mixed pairs',()=>{
 assert.equal(contactWidth(),2.75);assert.equal(contactLength(),5.2);
 const width=contactWidth('future-bike','future-bike'),length=contactLength('future-bike','future-bike');
 assert.equal(sweepCar(1.5,-10,1.5,10,width,length),null);
 assert.ok(sweepCar(1.5,-10,1.5,10,contactWidth('future-bike','future-racer'),contactLength('future-bike','future-racer')));
 assert.ok(sweepCar(0,-100,0,100,width,length));
});
test('bike cockpit keeps live mirrors, hands and instruments but no car wheels or front wing',()=>{
 const driver=createCarWorkshop().cockpit();driver.setVehicle('future-bike');driver.update(50,100,.5,true,{lateral:1,longitudinal:0,total:1});
 assert.equal(driver.group.getObjectByName('formula-front-wing')!.visible,false);
 assert.equal(driver.group.getObjectByName('bike-cockpit-body')!.visible,true);
 assert.equal(driver.group.rotation.z,0);assert.equal(driver.mirrors.length,2);assert.ok(driver.mirrors.every(m=>m.visible));
 driver.update(0,100,.5,true,{lateral:1,longitudinal:0,total:1});assert.equal(driver.group.rotation.z,0);
 driver.setVehicle('future-racer');driver.update(50,100,0,true);assert.equal(driver.group.getObjectByName('formula-front-wing')!.visible,true);assert.equal(driver.group.getObjectByName('bike-cockpit-body')!.visible,false);assert.equal(driver.group.rotation.z,0);
});

test('bike rider sits inside the original low canopy with an unobstructed mounted display and compact rear-view pods',()=>{
 const driver=createCarWorkshop().cockpit();driver.setVehicle('future-bike');
 for(const steer of [-1,0,1]){
  driver.update(60,0,steer,true);driver.group.rotation.z=0;driver.group.updateMatrixWorld(true);
  const body=driver.group.getObjectByName('bike-cockpit-body')!;
  assert.deepEqual(body.position.toArray(),[0,-1.23,-.28]);
  const glass=body.getObjectByName('closed-jet-glass-canopy') as Mesh;
  assert.ok(glass.material instanceof MeshBasicMaterial);assert.equal(glass.material.side,DoubleSide);assert.ok(glass.material.opacity<.1);assert.equal(glass.material.forceSinglePass,true);assert.equal(glass.material.depthWrite,false);
  assert.ok(body.getObjectByName('bike-canopy-reflection-batch'));
  const display=driver.group.getObjectByName('steering-speed-display')!;assert.equal(display.parent!.name,'bike-live-instruments');
  for(const x of [-.14,0,.14])for(const y of [-.08,0,.08]){
   const target=display.localToWorld(new Vector3(x,y,0));
   const hit=new Raycaster(new Vector3(),target.normalize()).intersectObject(driver.group,true).find(hit=>{for(let node:typeof hit.object|null=hit.object;node;node=node.parent)if(!node.visible)return false;return true;});
   assert.equal(hit?.object,display,'body, supports and handlebars must not cover the live speed display');
  }
  assert.ok(driver.mirrors.every(m=>Math.abs(m.position.x)<=.3&&m.scale.x<.6));
 }
 driver.setVehicle('future-racer');driver.update(60,0,0,true);assert.equal(driver.group.getObjectByName('steering-speed-display')!.parent,driver.steering);assert.ok(driver.mirrors.every(m=>Math.abs(m.position.x)>.9&&m.scale.x===1));
});
