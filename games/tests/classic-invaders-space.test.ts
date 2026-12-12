import {test} from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh,Mesh,Vector3,PerspectiveCamera,Raycaster} from 'three';
import {createClassicSpace} from '../src/lib/classic-invaders-space.ts';
import {positionClassicCockpit,CLASSIC_SPACE_LATERAL_SCALE} from '../src/lib/classic-invaders-view.ts';
import {newClassic,startClassic,stepClassic} from '../src/lib/classic-invaders-engine.ts';
test('main view contains solid shared spacecraft hulls, not planes or sprites',()=>{
 const space=createClassicSpace(),state=newClassic(),stats=space.draw(state,true);
 const ships=space.root.children.filter(c=>c.name==='volumetric-invader');assert.equal(ships.length,32);assert.ok(stats.farthest-stats.nearest>10);
 const hull=ships[0].getObjectByName('raised-hull') as Mesh;hull.geometry.computeBoundingBox();const size=hull.geometry.boundingBox!.getSize(new Vector3());assert.ok(size.y>2&&size.x>1&&size.z>2);assert.equal(ships[0].children.length,4);
 const depths=ships.map(o=>o.position.y);assert.ok(Math.max(...depths)-Math.min(...depths)>10);
});
test('actual asteroid volume erodes with shield damage and restarts without residual holes',()=>{
 const space=createClassicSpace(),state=newClassic();space.draw(state,true);const rocks=space.root.getObjectByName('floating-asteroid-cover') as InstancedMesh;assert.equal(rocks.count,184);
 rocks.computeBoundingBox();const bounds=rocks.boundingBox!;assert.ok(bounds.max.y-bounds.min.y>2);
 state.shields[0].hp=0;space.draw(state,true);assert.equal(rocks.count,183);space.draw(newClassic(),true);assert.equal(rocks.count,184);
});
test('volume presentation never mutates simulation or emits non-finite transforms',()=>{
 const state=newClassic(),space=createClassicSpace();startClassic(state);for(let i=0;i<180;i++)stepClassic(state,{move:Math.sin(i*.1),fire:true},1/60);
 const before=JSON.stringify(state);space.draw(state);space.draw(state,true);assert.equal(JSON.stringify(state),before);
 space.scene.traverse(o=>{assert.ok(o.matrixWorld.elements.every(Number.isFinite));if(o instanceof InstancedMesh)assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));});
 state.aliens=[];const stats=space.draw(state);assert.equal(stats.nearest,0);assert.equal(stats.farthest,0);assert.equal(stats.rocks,state.shields.filter(c=>c.hp>0).length);
});

test('all four solid boulders really hide the fleet when the gunner moves directly underneath',()=>{
 const space=createClassicSpace(),state=newClassic();space.draw(state,true);
 const rocks=space.root.getObjectByName('floating-asteroid-cover') as InstancedMesh;rocks.computeBoundingSphere();
 const ships=space.root.children.filter(o=>o.name==='volumetric-invader'),camera=new PerspectiveCamera(72,1.5,.1,350);
 function hidden(playerX:number){positionClassicCockpit(camera,playerX,CLASSIC_SPACE_LATERAL_SCALE);return ships.filter(ship=>{const target=ship.getWorldPosition(new Vector3()),distance=camera.position.distanceTo(target),ray=new Raycaster(camera.position,target.clone().sub(camera.position).normalize(),0,distance);return ray.intersectObject(rocks).length>0;}).length;}
 assert.equal(hidden(0),0,'the gap between boulders leaves the fleet visible');
 for(const x of [-10.5,-3.5,3.5,10.5])assert.equal(hidden(x),32,`the actual rock geometry must occlude the whole fleet below boulder ${x}`);
});
test('an empty shelter list never creates ghost asteroid instances',()=>{
 const space=createClassicSpace(),state=newClassic();state.shields=[];assert.equal(space.draw(state,true).rocks,0);
});

test('each altitude stack shows only its lowest surviving ship, from the armoured underside',()=>{
 const space=createClassicSpace(),state=newClassic(),camera=new PerspectiveCamera(72,1.5,.1,350);
 for(const playerX of [-8,0,8]){
  state.x=playerX;space.draw(state,true);positionClassicCockpit(camera,playerX,CLASSIC_SPACE_LATERAL_SCALE);
  const ships=space.root.children.filter(o=>o.name==='volumetric-invader'&&o.visible);
  for(let col=0;col<8;col++){
   const stack=ships.filter(o=>o.userData.col===col),front=stack.find(o=>o.userData.row===3)!;
   const screen=stack.map(o=>o.getWorldPosition(new Vector3()).project(camera));
   for(const p of screen){assert.ok(Math.abs(p.x-screen[0].x)<1e-10);assert.ok(Math.abs(p.y-screen[0].y)<1e-10);}
   for(const layer of stack){const target=layer.getWorldPosition(new Vector3()),ray=new Raycaster(camera.position,target.clone().sub(camera.position).normalize()),hit=ray.intersectObjects(stack,true)[0];assert.equal(hit.object.parent!.userData.alienId,front.userData.alienId);assert.ok(['raised-hull','armour-and-nacelles'].includes(hit.object.name),'an opaque belly surface, not the top reactor, faces the pilot');}
  }
 }
 state.x=0;state.aliens=state.aliens.filter(a=>a.col!==3||a.row!==3);space.draw(state,true);positionClassicCockpit(camera,0,CLASSIC_SPACE_LATERAL_SCALE);
 const stack=space.root.children.filter(o=>o.name==='volumetric-invader'&&o.visible&&o.userData.col===3),top=stack.find(o=>o.userData.row===0)!,target=top.getWorldPosition(new Vector3());
 const hit=new Raycaster(camera.position,target.clone().sub(camera.position).normalize()).intersectObjects(stack,true)[0];assert.equal(hit.object.parent!.userData.row,2,'destroying the bottom ship exposes the next higher layer');
});
