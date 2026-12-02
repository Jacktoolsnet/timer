import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {repairInvalidNormals} from '../src/lib/geometry-safety.ts';
import {FiniteColorPass} from '../src/lib/finite-color-pass.ts';
import {createFutureBike} from '../src/lib/future-bike.ts';
import {createCarWorkshop} from '../src/lib/race-car.ts';

test('invalid normals are repaired from real adjacent faces without changing geometry or good normals',()=>{
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,0,0,0],3));g.setIndex([0,1,2,3,3,3]);
 g.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,0,NaN,0,0,0,0,1,0,0,0],3));
 const positions=g.attributes.position.array.slice(),indices=g.index!.array.slice();
 assert.equal(repairInvalidNormals(g),3);assert.deepEqual(g.attributes.position.array,positions);assert.deepEqual(g.index!.array,indices);
 for(const i of [0,1,2])assert.deepEqual(Array.from(g.attributes.normal.array.slice(i*3,i*3+3)),[0,0,1]);
 assert.deepEqual(Array.from(g.attributes.normal.array.slice(9,12)),[0,1,0]);assert.equal(repairInvalidNormals(g),0);
});

test('every real vehicle mesh has finite nonzero normals, including close-up and traffic bike variants',()=>{
 const workshop=createCarWorkshop();
 for(const model of [createFutureBike(),createFutureBike({traffic:true}),createFutureBike({cockpit:true}),workshop.traffic(0),workshop.cockpit().group]){
  model.traverse(object=>{if(!(object instanceof THREE.Mesh))return;const normal=object.geometry.getAttribute('normal');if(!normal)return;
   for(let i=0;i<normal.count;i++){const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));assert.ok(Number.isFinite(length)&&length>=1e-8,object.name+' normal '+i);}
  });
 }
});

test('HDR guard is always fullscreen, depth-independent, resizable and leaves ordinary neon range available',()=>{
 const pass=new FiniteColorPass();pass.setSize(400,200);
 assert.deepEqual(pass.uniforms.texel.value.toArray(),[1/400,1/200]);assert.equal(pass.material.depthTest,false);assert.equal(pass.material.depthWrite,false);assert.equal(pass.material.blending,THREE.NoBlending);
 assert.match(pass.material.fragmentShader,/64\.0/);assert.match(pass.material.fragmentShader,/validHDR/);pass.dispose();
});
