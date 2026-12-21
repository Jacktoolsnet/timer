import {test} from 'node:test';
import assert from 'node:assert/strict';
import {InstancedMesh,Mesh,Vector3,PerspectiveCamera,Raycaster,Matrix4,AdditiveBlending,Color} from 'three';
import {createClassicSpace} from '../src/lib/classic-invaders-space.ts';
import {positionClassicCockpit,classicStackPoint,CLASSIC_SPACE_LATERAL_SCALE} from '../src/lib/classic-invaders-view.ts';
import {newClassic,startClassic,stepClassic,BONUS_Z} from '../src/lib/classic-invaders-engine.ts';
test('main view contains solid shared spacecraft hulls, not planes or sprites',()=>{
 const space=createClassicSpace(),state=newClassic(),stats=space.draw(state,true);
 const ships=space.root.children.filter(c=>c.name==='volumetric-invader');assert.equal(ships.length,32);assert.ok(stats.farthest-stats.nearest>10);
 const hull=ships[0].getObjectByName('alien-chassis') as Mesh;hull.geometry.computeBoundingBox();const size=hull.geometry.boundingBox!.getSize(new Vector3());assert.ok(size.y>2&&size.x>1&&size.z>2);assert.equal(ships[0].children.length,4);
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

test('more distant boulders still occlude the column directly above the gunner, with readable peripheral gaps',()=>{
 const space=createClassicSpace(),state=newClassic();space.draw(state,true);
 const rocks=space.root.getObjectByName('floating-asteroid-cover') as InstancedMesh;rocks.computeBoundingSphere();
 const ships=space.root.children.filter(o=>o.name==='volumetric-invader'),camera=new PerspectiveCamera(72,1.5,.1,350);
 function hidden(playerX:number){state.x=playerX;space.draw(state,true);positionClassicCockpit(camera,playerX,CLASSIC_SPACE_LATERAL_SCALE);return ships.filter(ship=>{const target=ship.getWorldPosition(new Vector3()),distance=camera.position.distanceTo(target),ray=new Raycaster(camera.position,target.clone().sub(camera.position).normalize(),0,distance);return ray.intersectObject(rocks).length>0;});}
 const gap=hidden(0);assert.ok(gap.length<16);assert.ok(!gap.some(ship=>[3,4].includes(ship.userData.col)),'the central firing gap remains open');
 for(const x of [-10.5,-3.5,3.5,10.5]){
  const blocked=hidden(x),nearest=state.aliens.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b).col;
  assert.ok(blocked.length>=16);assert.equal(blocked.filter(ship=>ship.userData.col===nearest).length,4,'a solid boulder still hides the entire nearest stack');
 }
 const matrix=new Matrix4(),position=new Vector3();
 for(let i=0;i<rocks.count;i++){rocks.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);assert.ok(position.y<30.6,'boulders are farther from the eye than their former 31–32 metre layer');}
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
   for(const layer of stack){const target=layer.getWorldPosition(new Vector3()),ray=new Raycaster(camera.position,target.clone().sub(camera.position).normalize()),hit=ray.intersectObjects(stack,true)[0];assert.equal(hit.object.parent!.userData.alienId,front.userData.alienId);assert.ok(['alien-chassis','carapace-armour'].includes(hit.object.name),'an opaque belly surface, not the top reactor, faces the pilot');}
  }
 }
 state.x=0;state.aliens=state.aliens.filter(a=>a.col!==3||a.row!==3);space.draw(state,true);positionClassicCockpit(camera,0,CLASSIC_SPACE_LATERAL_SCALE);
 const stack=space.root.children.filter(o=>o.name==='volumetric-invader'&&o.visible&&o.userData.col===3),top=stack.find(o=>o.userData.row===0)!,target=top.getWorldPosition(new Vector3());
 const hit=new Raycaster(camera.position,target.clone().sub(camera.position).normalize()).intersectObjects(stack,true)[0];assert.equal(hit.object.parent!.userData.row,2,'destroying the bottom ship exposes the next higher layer');
});

test('approaching invaders stay vertically centred and grow through real perspective on desktop and portrait screens',()=>{
 const space=createClassicSpace(),state=newClassic();state.x=state.aliens.find(a=>a.col===3)!.x;
 for(const aspect of [1.5,390/844]){
  const camera=new PerspectiveCamera(72,aspect,.1,350);positionClassicCockpit(camera,state.x,CLASSIC_SPACE_LATERAL_SCALE);
  let previousSize=0,centreY:number|undefined;
  for(const progress of [0,4.05,8.1,12.15,16.2,20.25,22.95]){
   state.time++;for(const a of state.aliens)a.z=-18+a.row*3.1+progress;
   space.draw(state,true);
   const stack=space.root.children.filter(o=>o.name==='volumetric-invader'&&o.visible&&o.userData.col===3);
   for(const ship of stack){const screen=ship.getWorldPosition(new Vector3()).project(camera);centreY??=screen.y;assert.ok(Math.abs(screen.y-centreY)<1e-10,`progress ${progress}: ship must stay on the initial central sightline, not drift up (${screen.y})`);assert.ok(Math.abs(screen.y)<.4,'the fleet stays in the central area of the viewport');}
   const front=stack.find(o=>o.userData.row===3)!;
   const top=front.localToWorld(new Vector3(0,0,-1.3)).project(camera),bottom=front.localToWorld(new Vector3(0,0,1.3)).project(camera),size=Math.abs(top.y-bottom.y);
   assert.ok(size>previousSize,'the same solid hull must appear larger at every approach step');assert.ok(Math.abs(top.y)<1&&Math.abs(bottom.y)<1,'the approaching ship remains inside the vertical viewport');previousSize=size;
   const target=stack.find(o=>o.userData.row===0)!.getWorldPosition(new Vector3()),hit=new Raycaster(camera.position,target.clone().sub(camera.position).normalize()).intersectObjects(stack,true)[0];assert.equal(hit.object.parent!.userData.row,3,'the bottom ship still hides higher layers throughout the approach');
  }
 }
});


test('bonus cruiser crosses the visible firing line and shares the actual plasma path at every approach depth',()=>{
 const space=createClassicSpace(),state=newClassic(),matrix=new Matrix4();
 for(const aspect of [1.5,390/844])for(const progress of [0,8.1,16.2,24.075])for(const playerX of [-8,0,8]){
  const camera=new PerspectiveCamera(72,aspect,.1,350);state.x=playerX;state.time++;
  for(const a of state.aliens)a.z=-18+a.row*3.1+progress;
  state.ufo={x:playerX,direction:1};state.bolts=[{id:10000,x:playerX,z:BONUS_Z,friendly:true}];
  space.draw(state,true);positionClassicCockpit(camera,playerX,CLASSIC_SPACE_LATERAL_SCALE);
  const bonus=space.root.getObjectByName('volumetric-bonus-cruiser')!,screen=bonus.getWorldPosition(new Vector3()).project(camera);
  const aim=classicStackPoint(playerX,-8.7+progress,playerX,progress).applyMatrix4(space.root.matrixWorld).project(camera);
  assert.ok(bonus.visible);assert.ok(Math.abs(screen.x)<1e-10,'the cruiser crosses directly over the firing column');assert.ok(Math.abs(screen.y)<.4,'the bonus target stays in the central viewport, not at the top edge');assert.ok(Math.abs(screen.y-aim.y)<1e-10,'no extra vertical aiming is needed to hit the cruiser');
  const plasma=space.root.getObjectByName('plasma-core') as InstancedMesh;plasma.getMatrixAt(0,matrix);
  const shot=new Vector3().setFromMatrixPosition(matrix);assert.ok(shot.distanceTo(bonus.position)<1e-4,'the rendered laser and collision target must meet at the same physical position');
 }
});

test('ion pulses keep bounded matched cores, depth-tested additive halos and magnetic rings',()=>{
 const space=createClassicSpace(),state=newClassic();state.bolts=[{id:1000,x:0,z:13,friendly:true},{id:1001,x:4,z:0,friendly:false}];space.draw(state);
 const core=space.root.getObjectByName('plasma-core') as InstancedMesh,halo=space.root.getObjectByName('plasma-halo') as InstancedMesh,rings=space.root.getObjectByName('plasma-pulse-rings') as InstancedMesh;
 for(const mesh of [core,halo,rings])assert.equal(mesh.count,2);
 const cm=core.material as import('three').MeshBasicMaterial,hm=halo.material as import('three').MeshBasicMaterial;
 assert.equal(cm.transparent,false);assert.equal(hm.depthWrite,false);assert.equal(hm.depthTest,true);assert.equal(hm.blending,AdditiveBlending);assert.ok(hm.opacity<=.25);
 for(let i=0;i<2;i++){const a=new Matrix4(),b=new Matrix4(),c=new Matrix4();core.getMatrixAt(i,a);halo.getMatrixAt(i,b);rings.getMatrixAt(i,c);assert.deepEqual(a.elements,b.elements);assert.deepEqual(a.elements,c.elements);assert.ok(a.elements.every(Number.isFinite));}
 state.bolts=[];space.draw(state,true);for(const mesh of [core,halo,rings])assert.equal(mesh.count,0);
});

test('hostile plasma stays on its firing column, never steering toward the moving cockpit',()=>{
 const space=createClassicSpace(),state=newClassic(),matrix=new Matrix4(),position=new Vector3(),axis=new Vector3();
 const core=space.root.getObjectByName('plasma-core') as InstancedMesh;
 for(const progress of [0,8.1,16.2]){
  for(const a of state.aliens)a.z=-18+a.row*3.1+progress;
  for(const shotX of [-9,0,9])for(const z of [-5,0,8,12,15,17]){
   state.bolts=[{id:10000,x:shotX,z,friendly:false}];let fixed:Vector3|undefined;
   for(const playerX of [-14,0,14]){
    state.x=playerX;space.draw(state,true);core.getMatrixAt(0,matrix);position.setFromMatrixPosition(matrix);
    assert.ok(Math.abs(position.x-shotX)<1e-5,'incoming laser remains at the fixed simulation X, at every depth');
    if(fixed)assert.ok(position.distanceTo(fixed)<1e-5,'moving the pilot cannot move a hostile projectile');else fixed=position.clone();
    axis.set(0,0,1).transformDirection(matrix);assert.ok(Math.abs(axis.x)<1e-5,'the plasma core must not point sideways toward the player');
   }
  }
 }
});

test('near-eye life-loss fragments remain small rather than becoming screen-filling polygons',()=>{
 const s=newClassic(),space=createClassicSpace(),matrix=new Matrix4();
 s.fragments=Array.from({length:12},(_,i)=>({x:0,z:17,vx:0,vz:0,life:.7-i*.02,color:'cyan' as const}));space.draw(s);
 const sparks=space.root.getObjectByName('impact-sparks') as InstancedMesh;assert.equal(sparks.count,12);
 for(let i=0;i<sparks.count;i++){
  sparks.getMatrixAt(i,matrix);const e=matrix.elements,distance=35-e[13],scale=Math.hypot(e[0],e[1],e[2]);
  assert.ok(distance>0);assert.ok(scale/distance<=1/14+1e-6,'constant bounded angular size even at the near plane');assert.ok(e.every(Number.isFinite));
 }
});


test('shield hits show surface-aligned pulses, persistent fractures and visible chunk erosion',()=>{
 const s=newClassic(),space=createClassicSpace();startClassic(s);s.march=s.enemyFire=s.ufoDelay=99;
 s.shields=[{id:2000,x:0,z:8,hp:2}];space.draw(s);
 const rocks=space.root.getObjectByName('floating-asteroid-cover') as InstancedMesh,lines=space.root.getObjectByName('asteroid-damage-lines') as InstancedMesh,pulses=space.root.getObjectByName('asteroid-hit-pulses') as InstancedMesh;
 const pristine=new Matrix4(),damaged=new Matrix4();rocks.getMatrixAt(0,pristine);assert.equal(lines.count,0);
 s.bolts=[{id:2001,x:0,z:8.4,friendly:true}];stepClassic(s,{move:0,fire:false},.05);space.draw(s);
 assert.equal(s.shields[0].hp,1);assert.equal(s.coverImpacts.length,1);assert.ok(s.fragments.every(f=>f.surface==='rock'));
 assert.equal(lines.count,1);assert.equal(pulses.count,1);rocks.getMatrixAt(0,damaged);assert.ok(damaged.getMaxScaleOnAxis()<pristine.getMaxScaleOnAxis()*.8);
 const flash=new Matrix4();pulses.getMatrixAt(0,flash);assert.ok(new Vector3().setFromMatrixPosition(flash).y>31,'hit flashes are on the boulder surface, not the distant fleet plane');
 s.bolts=[{id:2002,x:0,z:8.4,friendly:true}];stepClassic(s,{move:0,fire:false},.05);space.draw(s,true);
 assert.equal(s.shields[0].hp,0);assert.equal(rocks.count,0);assert.equal(lines.count,0);assert.equal(s.score,0);
 for(let i=0;i<60;i++)stepClassic(s,{move:0,fire:false},1/60);space.draw(s);assert.equal(pulses.count,0);
 space.draw(newClassic());assert.equal(lines.count,0);assert.equal(pulses.count,0);
});


test('a cover hit briefly lights only its own pile red, fades, and resets on a new run',()=>{
 const s=newClassic(),space=createClassicSpace();s.shields=[{id:2000,x:-3.5,z:8,hp:2},{id:2001,x:3.5,z:8,hp:2}];space.draw(s);
 const glow=space.root.getObjectByName('asteroid-hit-glow') as InstancedMesh;assert.equal(glow.count,0);
 s.coverImpacts=[{x:-3.5,z:8,life:.32}];space.draw(s);assert.equal(glow.count,1);
 const color=new Color();
 glow.getColorAt(0,color);const bright=color.r;assert.ok(color.r>color.g*4&&color.r>color.b*4);
 const matrix=new Matrix4();glow.getMatrixAt(0,matrix);assert.ok(new Vector3().setFromMatrixPosition(matrix).x<0);
 s.coverImpacts[0].life=.08;space.draw(s);glow.getColorAt(0,color);assert.ok(color.r<bright*.3);
 s.coverImpacts[0].life=.32;space.draw(s,true);glow.getColorAt(0,color);assert.ok(color.r<bright*.3);
 s.coverImpacts=[];space.draw(s);assert.equal(glow.count,0);
 s.coverImpacts=[{x:-3.5,z:8,life:.32}];space.draw(s);space.draw(newClassic());assert.equal(glow.count,0);
});

test('cockpit role designs follow the same wave rules as the tactical map and simulation',()=>{
 const s=newClassic(),space=createClassicSpace();s.wave=3;
 const scout={...s.aliens.find(a=>a.row===3)!,x:-5.5,z:-8.7},gunner={...s.aliens.find(a=>a.row===1)!,x:0,z:-8.7,charge:.4},armour={...s.aliens.find(a=>a.row===0)!,x:5.5,z:-8.7,hp:2};s.aliens=[scout,gunner,armour];space.draw(s,true);
 const ships=space.root.children.filter(o=>o.name==='volumetric-invader'&&o.visible);
 assert.deepEqual(ships.map(o=>o.userData.role),['scout','gunner','armored']);assert.deepEqual(ships.map(o=>o.userData.kind),['scarab','crab','overseer']);
 assert.equal(ships[1].userData.charging,true);assert.equal(ships[2].userData.armourBroken,false);
 armour.hp=1;gunner.charge=0;space.draw(s,true);assert.equal(ships[1].userData.charging,false);assert.equal(ships[2].userData.armourBroken,true);
});

test('continuous ray is visibly anchored below the reticle, with cached finite geometry and bounded split links',()=>{
 const s=newClassic(),space=createClassicSpace();startClassic(s);s.laserActive=true;s.laserEnd=-25;s.splitLinks=[{x:0,z:0,toX:4,toZ:0,life:.2}];space.draw(s);
 const ray=space.scene.getObjectByName('continuous-laser-core') as Mesh,links=space.scene.getObjectByName('split-shot-arcs') as InstancedMesh;assert.equal(ray.visible,true);assert.equal(links.count,1);
 const camera=new PerspectiveCamera(72,1.5,.1,350);positionClassicCockpit(camera,0,CLASSIC_SPACE_LATERAL_SCALE);
 const a=new Vector3(0,-.5,0).applyMatrix4(ray.matrixWorld).project(camera),b=new Vector3(0,.5,0).applyMatrix4(ray.matrixWorld).project(camera);assert.ok(Math.abs(a.y-b.y)>.25,'a sustained ray must not collapse to a dot on the upward sightline');
 const geometry=ray.geometry,before=JSON.stringify(s);space.draw(s,true);assert.equal(ray.geometry,geometry);assert.equal(JSON.stringify(s),before);space.scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
 s.laserActive=false;s.splitLinks=[];space.draw(s);assert.equal(ray.visible,false);assert.equal(links.count,0);
});

test('blocked continuous ray ends at the near asteroid surface rather than the distant fleet plane',()=>{
 const s=newClassic(),space=createClassicSpace();startClassic(s);s.laserActive=true;s.laserEnd=8;s.laserBlock='rock';space.draw(s);
 const ray=space.scene.getObjectByName('continuous-laser-core') as Mesh;
 const endpoint=new Vector3(0,.5,0).applyMatrix4(ray.matrixWorld);
 // The far end is the exposed rock surface at local Y=31.6, rotated into the
 // gunner's world by the same half-turn as every asteroid hit pulse.
 assert.ok(Math.abs(endpoint.y+31.6)<1e-6);assert.ok(endpoint.toArray().every(Number.isFinite));
});

test('neutralised shots produce cached dual energy rings and a small core without giant near-eye flashes',()=>{
 const s=newClassic(),space=createClassicSpace();s.clashImpacts=[{x:0,z:16.5,life:.3}];space.draw(s);
 const rings=space.scene.getObjectByName('shot-neutralisation-rings') as InstancedMesh,cores=space.scene.getObjectByName('shot-neutralisation-cores') as InstancedMesh;
 assert.equal(rings.count,2);assert.equal(cores.count,1);const matrix=new Matrix4();rings.getMatrixAt(0,matrix);const size=new Vector3().setFromMatrixScale(matrix);assert.ok(size.x<.3,'near-eye pulses stay compact');
 const geometry=rings.geometry,before=JSON.stringify(s);space.draw(s,true);assert.equal(JSON.stringify(s),before);assert.equal(rings.geometry,geometry);s.clashImpacts=[];space.draw(s);assert.equal(rings.count,0);assert.equal(cores.count,0);
});
