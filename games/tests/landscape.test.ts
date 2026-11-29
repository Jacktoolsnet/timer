import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createLandscape,terrainHeight} from '../src/lib/race-landscape.ts';
import {roadAt} from '../src/lib/race-engine.ts';

test('rolling terrain is low beside the barrier and continuous through world distance',()=>{
 for(const side of [-1,1])for(const s of [0,100,1000,100000000]){
  assert.equal(terrainHeight(s,10.8,side),-1.8);
  for(const q of [16,34,64,160,260,540]){
   const height=terrainHeight(s,q,side);assert.ok(Number.isFinite(height)&&height<400);
   assert.ok(Math.abs(height-terrainHeight(s+.001,q,side))<.01);
  }
 }
});
test('landscape geometry and skyline stay bounded throughout an endless drive',()=>{
 const landscape=createLandscape(new THREE.Scene());
 const hill=landscape.group.getObjectByName('right-neon-hills') as THREE.Mesh;
 const city=landscape.group.getObjectByName('neon-skyline') as THREE.InstancedMesh;
 const count=hill.geometry.attributes.position.count;
 for(const distance of [0,19.99,20,84,1000,100000000]){
  landscape.update(distance);assert.equal(landscape.group.children.length,4);assert.equal(city.count,72);
  assert.equal(hill.geometry.attributes.position.count,count);
  const base=Math.floor(distance/20)*20,p=roadAt(base-240),positions=hill.geometry.attributes.position;
  assert.ok(Math.abs(positions.getX(0)-(-p.x-10.8))<.0001);
  assert.ok(Math.abs(positions.getY(0)-(p.y-1.8))<.0001);
  for(const name of ['position','normal','neon'])assert.ok(Array.from(hill.geometry.attributes[name].array).every(Number.isFinite));
  assert.ok(Array.from(city.instanceMatrix.array).every(Number.isFinite));
 }
});
test('terrain grid and tower colours remain anchored when chunks recycle',()=>{
 const landscape=createLandscape(new THREE.Scene());
 const hill=landscape.group.getObjectByName('right-neon-hills') as THREE.Mesh;
 landscape.update(19.99);const row=13*6;
 const old=[hill.geometry.attributes.position.getX(row),hill.geometry.attributes.position.getY(row)];
 const neon=Array.from(hill.geometry.attributes.neon.array.slice(row*3,row*3+3));
 landscape.update(20);
 assert.deepEqual([hill.geometry.attributes.position.getX(0),hill.geometry.attributes.position.getY(0)],old);
 assert.deepEqual(Array.from(hill.geometry.attributes.neon.array.slice(0,3)),neon);
 const city=landscape.group.getObjectByName('neon-skyline') as THREE.InstancedMesh;
 const matrix=new THREE.Matrix4();landscape.update(83.99);city.getMatrixAt(4,matrix);
 const before=new THREE.Vector3().setFromMatrixPosition(matrix);before.z+=landscape.group.position.z+83.99;
 const tint=Array.from(city.geometry.attributes.facadeTint.array.slice(4*3,4*3+3));
 landscape.update(84);city.getMatrixAt(0,matrix);
 const after=new THREE.Vector3().setFromMatrixPosition(matrix);after.z+=landscape.group.position.z+84;
 assert.ok(before.distanceTo(after)<.0001);
 assert.deepEqual(Array.from(city.geometry.attributes.facadeTint.array.slice(0,3)),tint);
});
