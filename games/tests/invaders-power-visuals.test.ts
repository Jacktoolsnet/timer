import {POWER_KINDS} from '../src/lib/invaders-powerups.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createPowerVisuals} from '../src/lib/invaders-power-visuals.ts';
import {newClassic} from '../src/lib/classic-invaders-engine.ts';
test('volumetric supply capsules have distinct opaque reliefs, one visible model and no state mutations',()=>{
 const s=newClassic(),models=createPowerVisuals(new T.Group()),assets:T.BufferGeometry[]=[];
 models.root.traverse(o=>{if(o instanceof T.Mesh){assets.push(o.geometry);assert.equal((o.material as T.Material).transparent,false);assert.equal((o.material as T.Material).depthWrite,true);}});
 const signatures=[];for(const kind of POWER_KINDS){
  s.pickups=[{id:999,kind,x:2,z:5}];const before=JSON.stringify(s);models.draw(s,(p,t)=>t.set(p.x,1,p.z),.8,true);assert.equal(JSON.stringify(s),before);
  const visible=models.root.children.filter(o=>o.visible);assert.equal(visible.length,1);assert.equal(visible[0].name,'supply-'+kind);assert.deepEqual(visible[0].position.toArray(),[2,1,5]);assert.equal(visible[0].rotation.y,0);assert.equal(visible[0].userData.visual,'volumetric-capsule');assert.equal(visible[0].children.length,4);
  const bounds=new T.Box3().setFromObject(visible[0]),size=bounds.getSize(new T.Vector3());assert.ok(size.y/Math.max(size.x,size.z)>.65,'the capsule must have real depth, not a shallow sign');assert.ok(size.x<2&&size.y<2&&size.z<2,'detail stays inside a small bounded visual envelope');
  signatures.push(JSON.stringify(visible[0].children.map(o=>({vertices:Array.from((o as T.Mesh).geometry.getAttribute('position').array),position:o.position.toArray(),angle:o.rotation.y}))));
 }
 assert.equal(new Set(signatures).size,6);s.pickups=[];models.draw(s,()=>{});assert.equal(models.root.children.some(o=>o.visible),false);
 const after:T.BufferGeometry[]=[];models.root.traverse(o=>{if(o instanceof T.Mesh)after.push(o.geometry);});assert.deepEqual(after,assets);
});


test('capsules expose their raised symbol towards the pilot and only rock gently; reduced motion is static',()=>{
 const s=newClassic(),models=createPowerVisuals(new T.Group());
 for(const kind of POWER_KINDS){
  s.pickups=[{id:999,kind,x:0,z:0}];models.draw(s,(_p,t)=>t.set(0,0,0),1,true);
  const capsule=models.root.children.find(o=>o.visible)!;capsule.rotation.set(0,0,0);capsule.updateMatrixWorld(true);
  const target=new T.Vector3(kind==='double'?.3:0,.9,0),eye=new T.Vector3(target.x,10,0),hit=new T.Raycaster(eye,target.clone().sub(eye).normalize()).intersectObject(capsule,true)[0];
  assert.ok(['supply-colour','supply-energy'].includes(hit.object.name),'the icon is a real raised face, not hidden behind the housing');
  let first:T.Euler|undefined;for(const time of [0,1,7,30]){s.time=time;models.draw(s,(_p,t)=>t.set(0,0,0),1,true);first??=capsule.rotation.clone();assert.ok(capsule.rotation.equals(first));}
  for(const time of [0,1,7,30]){s.time=time;models.draw(s,(_p,t)=>t.set(0,0,0));assert.ok(capsule.rotation.x>=.17&&capsule.rotation.x<=.31);assert.ok(Math.abs(capsule.rotation.y)<=.1);assert.ok(Math.abs(capsule.rotation.z)<=.205);}
 }
});
