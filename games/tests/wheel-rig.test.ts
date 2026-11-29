import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {createWheelRig,updateWheelRig} from '../src/lib/wheel-rig.ts';

test('steered wheel axle and light-ring centres stay fixed at every driving distance',()=>{
 for(const steer of [-.14,0,.14]){
  const rig=createWheelRig(.43);rig.steering.position.set(.98,-.63,-1.65);
  const axle=new Vector3(Math.cos(steer),0,-Math.sin(steer));
  const centre=rig.steering.position.clone();
  for(let i=0;i<=32;i++){
   updateWheelRig(rig,i/32*2*Math.PI*.43,steer);
   rig.steering.updateMatrixWorld(true);
   const actualAxle=new Vector3(1,0,0).transformDirection(rig.rolling.matrixWorld);
   assert.ok(actualAxle.distanceTo(axle)<1e-12,'rolling must not tilt the steered axle');
   for(const side of [-1,1]){
    const actual=new Vector3(side*.155,0,0).applyMatrix4(rig.rolling.matrixWorld);
    const expected=centre.clone().addScaledVector(axle,side*.155);
    assert.ok(actual.distanceTo(expected)<1e-12,'light rings must not orbit their axle');
   }
  }
 }
});
test('tyres never rotate, including while steering at rest',()=>{
 const rig=createWheelRig(.43);
 for(const steer of [-.14,.14])for(const distance of [0,.5,1,4,1000000]){
  updateWheelRig(rig,distance,steer);rig.steering.updateMatrixWorld(true);
  const axle=new Vector3(Math.cos(steer),0,-Math.sin(steer));
  const tread=new Vector3(0,.43,0).applyMatrix4(rig.rolling.matrixWorld);
  assert.ok(Math.abs(tread.dot(axle))<1e-12);
  assert.ok(Math.abs(tread.length()-.43)<1e-12);
  assert.equal(rig.steering.rotation.x,0);
  assert.equal(rig.rolling.rotation.x,0);
  assert.equal(rig.rolling.rotation.y,0);
  assert.equal(rig.rolling.rotation.z,0);
 }
});
