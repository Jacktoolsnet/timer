import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRaceRoad} from '../src/lib/race-road.ts';
import {createCircuitRoad} from '../src/lib/circuit-road.ts';
import {ROAD_EDGE_PROFILE} from '../src/lib/race-road-style.ts';
import {createRaceSky} from '../src/lib/race-environment.ts';
import {createNeonTerrainMaterial,createSkylineMaterial,neonTerrainHeight,terrainHeight} from '../src/lib/race-landscape.ts';
import {circuitTerrainHeight,circuitClearance,createCircuitEnvironment} from '../src/lib/circuit-environment.ts';
import {CIRCUIT_LENGTH,circuitPoint} from '../src/lib/circuit-course.ts';
const mesh=(group:THREE.Group,name:string)=>group.getObjectByName(name) as THREE.Mesh;

test('closed road shares every endless barrier/kerb/light layer and identical materials',()=>{
 const endless=createRaceRoad(new THREE.Scene(),new THREE.MeshStandardMaterial()),closed=createCircuitRoad(new THREE.Scene(),new THREE.MeshStandardMaterial());endless.update(0);
 for(const name of [...ROAD_EDGE_PROFILE.map(p=>p.name),'edge-light-wash-left','edge-light-wash-right']){
  const a=mesh(endless.group,name),b=mesh(closed.group,name);assert.ok(a&&b,name);
  const am=a.material as THREE.MeshStandardMaterial,bm=b.material as THREE.MeshStandardMaterial;
  assert.equal(am.type,bm.type);assert.equal(am.color.getHexString(),bm.color.getHexString());assert.equal(am.roughness,bm.roughness);assert.equal(am.metalness,bm.metalness);assert.equal(am.side,bm.side);assert.equal(am.toneMapped,bm.toneMapped);
  assert.ok(Array.from(b.geometry.attributes.position.array).every(Number.isFinite));
 }
 const kerb=mesh(closed.group,'red-white-kerb'),color=kerb.geometry.attributes.color;assert.equal(color.getX(0),mesh(endless.group,'red-white-kerb').geometry.attributes.color.getX(0));
 for(const name of ['lamp-housings','luminous-bollards','bollard-bases','barrier-joints','lane-dashes'])assert.ok(closed.group.getObjectByName(name),name);
 const face=mesh(closed.group,'barrier-face').geometry.attributes.position;
 assert.ok(Math.abs(face.getY(0)-.08)<1e-6);assert.ok(Math.abs(face.getY(2)-.87)<1e-6);
 const p=circuitPoint(0,-10.12);assert.ok(Math.abs(face.getX(0)+p.x)<.0001);assert.ok(Math.abs(face.getZ(0)-p.z)<.0001);
});

test('shared neon relief is unchanged for the endless opening and never covers any circuit road leg',()=>{
 for(let s=0;s<1000;s+=43)for(const q of [10.8,16,48,160,340])for(const side of [-1,1])assert.equal(neonTerrainHeight(s,q,side),terrainHeight(s,q,side));
 for(let s=0;s<CIRCUIT_LENGTH;s+=7)for(const offset of [-10.7,0,10.7]){
  const p=circuitPoint(s,offset);assert.ok(circuitTerrainHeight(p.x,p.z)<-.5);assert.ok(circuitClearance(p.x,p.z)<12);
 }
});

test('circuit uses the actual endless sky, rounded terrain shader and detailed skyline shader',()=>{
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#000000',.1);const environment=createCircuitEnvironment(scene);
 const hills=mesh(environment.group,'rounded-neon-hills'),city=mesh(environment.group,'neon-skyline');
 assert.equal((hills.material as THREE.ShaderMaterial).fragmentShader,createNeonTerrainMaterial().fragmentShader);
 assert.equal((city.material as THREE.ShaderMaterial).fragmentShader,createSkylineMaterial().fragmentShader);
 assert.ok(hills.geometry.attributes.barycentric);assert.ok(hills.geometry.attributes.neon);assert.ok(city.geometry.attributes.facadeSize);assert.ok(city.geometry.attributes.facadeTint);
 const skyline=city as THREE.InstancedMesh,matrix=new THREE.Matrix4(),position=new THREE.Vector3();
 for(let i=0;i<skyline.count;i++){skyline.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);assert.ok(circuitClearance(-position.x,position.z)>80);}
 assert.equal(scene.fog.density,.0011);assert.equal(scene.fog.color.getHexString(),'241736');
 const reference=createRaceSky(new THREE.Scene());assert.equal(environment.sky.sun.material.fragmentShader,reference.sun.material.fragmentShader);assert.match(reference.sun.material.fragmentShader,/discard/);
 environment.update(400,-250);assert.deepEqual(environment.sky.sky.position.toArray(),[400,0,-250]);assert.deepEqual(environment.sky.sun.position.toArray(),[510,155,800]);
 assert.ok(scene.getObjectByName('moon-orbit'));assert.ok(scene.getObjectByName('neon-stars'));
 const terrainMeshes=environment.group.children.filter(child=>child.name==='rounded-neon-hills');environment.group.updateMatrixWorld(true);
 const ray=new THREE.Raycaster();
 for(let s=0;s<CIRCUIT_LENGTH;s+=47)for(const offset of [-10.7,0,10.7]){
  const p=circuitPoint(s,offset);ray.set(new THREE.Vector3(-p.x,5,p.z),new THREE.Vector3(0,-1,0));
  const hits=ray.intersectObjects(terrainMeshes,false);assert.ok(hits.length);assert.ok(hits[0].point.y<-.5,'interpolated terrain triangles must also stay below every road leg');
 }
 assert.ok(environment.group.children.length<=103); // Static, bounded chunks plus two instanced skyline draws.
});
