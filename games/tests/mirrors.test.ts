import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createRaceMirrors,MIRROR_WIDTH,MIRROR_HEIGHT,MIRROR_INTERVAL} from '../src/lib/race-mirrors.ts';
import {createCarWorkshop} from '../src/lib/race-car.ts';
import {createRace,stepRace,emptyControls,FIXED_STEP} from '../src/lib/race-engine.ts';
function setup(){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),driver=createCarWorkshop().cockpit();scene.add(camera);camera.add(driver.group);camera.position.set(0,1.45,0);camera.lookAt(0,1.45,50);
 let target:THREE.WebGLRenderTarget|null=null,renders=0,throwOnRender=false;
 const renderer={getRenderTarget:()=>target,setRenderTarget:(t:THREE.WebGLRenderTarget|null)=>{target=t;},clear:()=>{},render:()=>{assert.equal(driver.group.visible,false);renders++;if(throwOnRender)throw new Error('Test GPU failure');}};
 const mirrors=createRaceMirrors(renderer as unknown as THREE.WebGLRenderer,scene,driver.group,driver.mirrors);
 return {scene,driver,mirrors,renderer,get renders(){return renders;},set fail(v:boolean){throwOnRender=v;}};
}
test('cockpit has two independent, horizontally reversed glass planes in the existing mirror shells',()=>{
 const {driver,mirrors}=setup();assert.equal(driver.mirrors.length,2);assert.notEqual(mirrors.views[0].target,mirrors.views[1].target);
 for(const glass of driver.mirrors){assert.ok(glass.geometry instanceof THREE.PlaneGeometry);assert.equal(glass.geometry.attributes.uv.getX(0),1);assert.equal(glass.geometry.attributes.uv.getX(1),0);assert.equal(glass.geometry.attributes.uv.getY(0),1);}
 mirrors.dispose();
});
test('rear views use bounded targets, point backwards and update at most fifteen times per simulation second',()=>{
 const s=setup(),race=createRace();assert.equal(s.mirrors.update(race),true);assert.equal(s.renders,2);assert.equal(s.driver.group.visible,true);
 for(const view of s.mirrors.views){assert.equal(view.target.width,MIRROR_WIDTH);assert.equal(view.target.height,MIRROR_HEIGHT);assert.ok(view.camera.getWorldDirection(new THREE.Vector3()).dot(new THREE.Vector3(Math.sin(race.heading),0,-Math.cos(race.heading)))>.95);assert.equal(view.camera.far,230);}
 assert.notEqual(s.mirrors.views[0].camera.position.x,s.mirrors.views[1].camera.position.x);
 assert.equal(s.mirrors.update(race),false);race.elapsed=MIRROR_INTERVAL-.001;assert.equal(s.mirrors.update(race),false);
 race.elapsed=MIRROR_INTERVAL;assert.equal(s.mirrors.update(race),true);assert.equal(s.renders,4);
 assert.equal(s.mirrors.update(race,true),true);assert.equal(s.renders,6);
 race.elapsed=0;assert.equal(s.mirrors.update(race),true,'restart refreshes the previous run image');s.mirrors.dispose();
});
test('mirror rendering restores the target and cockpit even after a graphics error; dispose releases both targets',()=>{
 const s=setup(),prior=new THREE.WebGLRenderTarget(2,2);s.renderer.setRenderTarget(prior);s.fail=true;
 assert.throws(()=>s.mirrors.update(createRace()),/GPU failure/);assert.equal(s.renderer.getRenderTarget(),prior);assert.equal(s.driver.group.visible,true);
 let disposed=0;for(const view of s.mirrors.views)view.target.addEventListener('dispose',()=>disposed++);
 s.mirrors.dispose();s.mirrors.dispose();assert.equal(disposed,2);assert.equal(s.mirrors.update(createRace(),true),false);
 for(const view of s.mirrors.views)assert.equal(view.mesh.material,view.original);prior.dispose();
});
test('passed opponents stay behind the player for the mirrors and only recycle beyond the rear viewing range',()=>{
 const r=createRace(),c=r.traffic[0];r.traffic=[c];c.distance=-100;c.driver=undefined;c.speed=30;c.offset=c.target=6;
 stepRace(r,emptyControls(),FIXED_STEP);assert.ok(c.distance<0);assert.ok(c.distance>-100);
 c.distance=-310;stepRace(r,emptyControls(),FIXED_STEP);assert.ok(c.distance>300);
});
