import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBasicMaterial,MeshStandardMaterial} from 'three';
import {createCarWorkshop} from '../src/lib/race-car.ts';

test('cockpit gloves and live instrument screen are mounted to the steering wheel',()=>{
 const driver=createCarWorkshop().cockpit();
 for(const name of ['left-racing-glove','right-racing-glove','steering-speed-display'])assert.equal(driver.group.getObjectByName(name)?.parent,driver.steering);
 for(const steer of [-1,0,1]){
  driver.update(80,100,steer,true);
  assert.equal(driver.steering.rotation.z,-steer*.24);
  const gloves=['left-racing-glove','right-racing-glove'].map(name=>driver.group.getObjectByName(name)!);
  assert.ok(gloves[0].position.x<0&&gloves[1].position.x>0);
 }
});
test('slicks use stationary soft reflections instead of spinning markings',()=>{
 const driver=createCarWorkshop().cockpit();
 for(const distance of [0,10,1000000]){
  driver.update(60,distance,.6,true);let reflections=0,wheels=0;
  driver.group.traverse(object=>{
   if(object.name==='slick-light-reflection'){reflections++;assert.equal(object.rotation.x,0);const mesh=object as Mesh;assert.ok(mesh.material&&!Array.isArray(mesh.material)&&mesh.material.transparent);}
   if(object.name==='steerable-slick'){wheels++;assert.equal(object.rotation.y,-.6*.14);assert.equal(object.children[0].rotation.x,0);}
  });
  assert.equal(wheels,2);assert.equal(reflections,2);
 }
});
test('opponents have four slicks and finite, bounded reusable geometry',()=>{
 const workshop=createCarWorkshop();
 for(let i=0;i<3;i++){
  const car=workshop.traffic(i);let wheels=0,meshes=0;
  car.traverse(object=>{if(object.name==='steerable-slick')wheels++;if(object instanceof Mesh){meshes++;assert.ok(Array.from(object.geometry.attributes.position.array).every(Number.isFinite));}});
  assert.equal(wheels,4);assert.ok(meshes<25);
 }
});


test('low-speed wheel and glove angles increase without moving the cockpit',()=>{
 const driver=createCarWorkshop().cockpit();driver.update(60,0,1,true);
 const fast=Math.abs(driver.steering.rotation.z);driver.update(0,0,1,true);
 assert.ok(Math.abs(driver.steering.rotation.z)>fast);
 assert.equal(driver.group.position.length(),0);
 driver.group.traverse(object=>{if(object.name==='steerable-slick')assert.ok(Math.abs(object.rotation.y)>.4);});
});


test('opponents have steady HDR contours, larger rear beacons and a soft road glow',()=>{
 const workshop=createCarWorkshop();
 for(let i=0;i<3;i++){
  const car=workshop.traffic(i);
  const contours=car.getObjectByName('opponent-light-contours') as Mesh;
  const beacon=car.getObjectByName('opponent-rear-beacon') as Mesh;
  for(const mesh of [contours,beacon]){
   assert.ok(mesh?.material instanceof MeshBasicMaterial);
   const color=(mesh.material as MeshBasicMaterial).color;
   assert.ok(Math.max(color.r,color.g,color.b)>2,'lighting must exceed the bloom threshold');
  }
  const body=car.getObjectByName('opponent-body') as Mesh;
  assert.ok((body.material as MeshStandardMaterial).emissiveIntensity>=.25);
  const glow=car.getObjectByName('opponent-underglow') as Mesh;
  const material=glow.material as MeshBasicMaterial;
  assert.ok(material.transparent&&!material.depthWrite&&material.map);
  assert.ok(material.opacity>0&&material.opacity<=.4);
  assert.equal(glow.position.y,.025);
 }
});
