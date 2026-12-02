import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {addCockpitCompositing} from '../src/lib/cockpit-compositing.ts';

test('only the motorcycle cockpit bypasses bloom, including repeated vehicle switches',()=>{
 const passes:Pass[]=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),bloom=new Pass();
 const compositing=addCockpitCompositing({addPass:pass=>{passes.push(pass);}},scene,camera,bloom);
 assert.equal(passes.length,3);assert.equal(passes[1],bloom);
 for(const id of [undefined,'future-bike','future-racer','future-bike']){
  compositing.setVehicle(id);
  assert.equal(passes[0].enabled,id!=='future-bike');assert.equal(passes[2].enabled,id==='future-bike');
  assert.equal(bloom.enabled,true);
 }
 for(const pass of [passes[0],passes[2]]){
  assert.equal((pass as {clear?:boolean}).clear,false);
  assert.equal((pass as {clearDepth?:boolean}).clearDepth,true);
 }
});
