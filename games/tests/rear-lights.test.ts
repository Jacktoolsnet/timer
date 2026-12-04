import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBasicMaterial,Color} from 'three';
import {createRaceWorkshop} from '../src/lib/race-workshop.ts';
import {REAR_LIGHT_COLOR,REAR_TAIL_BRIGHTNESS,trafficBrakeBrightness,type TrafficBrake} from '../src/lib/traffic-brakes.ts';

test('car and motorcycle rear outlines and brake lenses share the same red, intensity and flash phase',()=>{
 const workshop=createRaceWorkshop(),car=workshop.traffic(0),bike=workshop.traffic(1),otherCar=workshop.traffic(2),otherBike=workshop.traffic(4);
 const lamps=(root:typeof car)=>root.userData.vehicleId==='future-bike'
  ?['bike-brake-red-batch','bike-rear-visibility-batch'].map(name=>root.getObjectByName(name))
  :['opponent-brake-light','opponent-rear-beacon'].map(name=>root.getObjectByName(name));
 const colors=(root:typeof car)=>lamps(root).map(mesh=>{
  assert.ok(mesh instanceof Mesh&&mesh.material instanceof MeshBasicMaterial);
  assert.equal(mesh.material.toneMapped,false);assert.equal(mesh.material.fog,false);
  assert.ok(mesh.material.color.r>mesh.material.color.g*10&&mesh.material.color.r>mesh.material.color.b*10);
  return mesh.material.color.clone();
 });
 const base=new Color(REAR_LIGHT_COLOR).multiplyScalar(REAR_TAIL_BRIGHTNESS);
 for(const root of [car,bike,otherCar,otherBike])for(const color of colors(root))assert.deepEqual(color,base);
 for(const [brake,time,reduced] of [
  [undefined,0,false],[{level:1,hold:.35},0,false],
  [{level:2,hold:.35},0,false],[{level:2,hold:.35},.3,false],
  [{level:2,hold:.35},.5,false],[{level:2,hold:.35},.3,true],
  [undefined,1,false],
 ] as [TrafficBrake|undefined,number,boolean][]){
  const expected=new Color(REAR_LIGHT_COLOR).multiplyScalar(trafficBrakeBrightness(brake,time,reduced));
  for(const root of [car,bike]){workshop.updateTrafficBrake(root,brake,time,reduced);for(const color of colors(root))assert.deepEqual(color,expected);}
  for(const root of [otherCar,otherBike])for(const color of colors(root))assert.deepEqual(color,base,'other vehicles keep their own signal state');
 }
});
