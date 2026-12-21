import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createInvadersWeaponSelector,WEAPON_SWITCH_SECONDS} from '../src/lib/invaders-weapon-selector.ts';
import {newClassic} from '../src/lib/classic-invaders-engine.ts';
import {createClassicCockpit} from '../src/lib/classic-invaders-cockpit.ts';
test('single folds down before the twin rises, then the expiry reverses the sequence',()=>{
 const s=newClassic(),select=createInvadersWeaponSelector();assert.equal(select(s).singleAngle,0);s.doubleTime=8;assert.equal(select(s).changing,true);
 s.time=WEAPON_SWITCH_SECONDS*.25;let pose=select(s);assert.ok(pose.singleAngle<0);assert.equal(pose.singleVisible,true);assert.equal(pose.twinVisible,false);assert.equal(pose.twinAngle,-Math.PI/2);
 s.time=WEAPON_SWITCH_SECONDS*.75;pose=select(s);assert.equal(pose.singleVisible,false);assert.equal(pose.twinVisible,true);assert.ok(pose.twinAngle<0);assert.ok(pose.twinAngle>-Math.PI/2);
 s.time=WEAPON_SWITCH_SECONDS;pose=select(s);assert.equal(pose.progress,1);assert.equal(pose.twinAngle,0);assert.equal(pose.changing,false);
 s.doubleTime=0;select(s);s.time+=WEAPON_SWITCH_SECONDS*.25;pose=select(s);assert.equal(pose.twinVisible,true);assert.ok(pose.twinAngle<0);assert.equal(pose.singleVisible,false);
 s.time+=WEAPON_SWITCH_SECONDS;pose=select(s);assert.equal(pose.progress,0);assert.equal(pose.singleAngle,0);assert.equal(pose.singleVisible,true);assert.equal(pose.changing,false);
});
test('pause/countdown redraws freeze the hinge; reversal, clock rewind and run reset are bounded',()=>{
 const s=newClassic(),select=createInvadersWeaponSelector();select(s);s.doubleTime=8;select(s);s.time=.2;const paused=select(s);for(let i=0;i<20;i++)assert.deepEqual(select(s),paused);
 s.doubleTime=0;const reversed=select(s);assert.equal(reversed.progress,paused.progress);s.time+=1;assert.equal(select(s).progress,0);
 s.doubleTime=8;select(s);s.time=0;assert.equal(select(s).progress,1);const fresh=newClassic();assert.equal(select(fresh).progress,0);
});
test('reduced motion switches instantly without folding, flashes, recoil or simulation changes',()=>{
 const s=newClassic(),cockpit=createClassicCockpit();cockpit.draw(s,true);s.doubleTime=8;s.cooldown=.22;const before=JSON.stringify(s);cockpit.draw(s,true);assert.equal(JSON.stringify(s),before);assert.equal(cockpit.twin.visible,true);assert.equal(cockpit.gun.visible,false);assert.equal(cockpit.twin.rotation.x,.15);assert.equal(cockpit.scene.userData.weaponChanging,false);
 cockpit.scene.traverse(o=>{if(o.name.includes('muzzle-plasma'))assert.equal(o.visible,false);});assert.equal(cockpit.twin.position.z,-2.5);
 s.doubleTime=0;cockpit.draw(s,true);assert.equal(cockpit.gun.visible,true);assert.equal(cockpit.twin.visible,false);
});
test('both weapons have cached distinct geometry, twin muzzle effects and finite unobstructive poses',()=>{
 const s=newClassic(),cockpit=createClassicCockpit(),geometries:T.BufferGeometry[]=[];cockpit.scene.traverse(o=>{if(o instanceof T.Mesh)geometries.push(o.geometry);});cockpit.draw(s);s.doubleTime=8;cockpit.draw(s);
 for(const time of [.1,.25,.4,.55]){s.time=time;const before=JSON.stringify(s);cockpit.draw(s);assert.equal(JSON.stringify(s),before);assert.equal(cockpit.gun.visible&&cockpit.twin.visible,false);cockpit.scene.updateMatrixWorld(true);cockpit.scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));}
 s.cooldown=.22;cockpit.draw(s);const flashes:T.Object3D[]=[];cockpit.twin.traverse(o=>{if(o.name==='twin-muzzle-plasma')flashes.push(o);});assert.equal(flashes.length,2);assert.ok(flashes.every(o=>o.visible));assert.deepEqual(flashes.map(o=>o.position.x),[-.255,.255]);assert.equal(cockpit.scene.getObjectByName('local-muzzle-plasma')!.visible,false);
 const after:T.BufferGeometry[]=[];cockpit.scene.traverse(o=>{if(o instanceof T.Mesh)after.push(o.geometry);});assert.deepEqual(after,geometries);
 for(const aspect of [1150/780,390/640]){cockpit.setAspect(aspect);cockpit.scene.updateMatrixWorld(true);const screen=cockpit.scene.getObjectByName('live-system-display')!;for(const x of [-.27,-.12,.12,.27])for(const y of [-.12,0,.12]){const target=screen.localToWorld(new T.Vector3(x,y,0)),hit=new T.Raycaster(new T.Vector3(),target.clone().normalize()).intersectObjects(cockpit.scene.children,true)[0];assert.equal(hit.object.name,'live-system-display');}}
});
