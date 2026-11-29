import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRaceRoad,curbIsRed} from '../src/lib/race-road.ts';
import {roadAt} from '../src/lib/race-engine.ts';

test('road layers stay aligned with the road and fixed in size over an endless drive',()=>{
 const scene=new THREE.Scene(),road=createRaceRoad(scene,new THREE.MeshBasicMaterial());
 const meshes=road.group.children.length;
 const kerb=road.group.children.find(m=>m.name==='red-white-kerb') as THREE.Mesh;
 const face=road.group.children.find(m=>m.name==='barrier-face') as THREE.Mesh;
 const count=kerb.geometry.attributes.position.count;
 for(const distance of [0,7.99,8,241,1000000]){
  road.update(distance);
  assert.equal(road.group.children.length,meshes);
  assert.equal(kerb.geometry.attributes.position.count,count);
  const base=Math.floor(distance/8)*8-240,p=roadAt(base),v=kerb.geometry.attributes.position;
  assert.ok(Math.abs(v.getX(0)-(-p.x-9.02))<.0001);
  assert.ok(Math.abs(v.getY(0)-(p.y+.045))<.0001);
  assert.ok(Math.abs((v.getZ(0)+road.group.position.z)-(base-distance))<.0001);
  assert.ok(Math.abs(face.geometry.attributes.position.getX(0)-(-p.x-10.12))<.0001);
  for(const child of road.group.children){const m=child as THREE.Mesh;assert.ok(Array.from(m.geometry.attributes.position.array).every(Number.isFinite));}
 }
});
test('red-white kerb stripes remain anchored when the road window advances',()=>{
 const road=createRaceRoad(new THREE.Scene(),new THREE.MeshBasicMaterial());
 const kerb=road.group.children.find(m=>m.name==='red-white-kerb') as THREE.Mesh;
 road.update(7.99);const colors=kerb.geometry.attributes.color;
 const before=[colors.getX(24),colors.getY(24),colors.getZ(24)]; // s=-232
 road.update(8);
 assert.deepEqual([colors.getX(0),colors.getY(0),colors.getZ(0)],before);
 assert.equal(curbIsRed(0),true);assert.equal(curbIsRed(2),false);assert.equal(curbIsRed(4),true);
});
