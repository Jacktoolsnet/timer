import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {addCockpitCompositing} from '../src/lib/cockpit-compositing.ts';
import {BikeCockpitPass} from '../src/lib/bike-cockpit-pass.ts';
import {FiniteColorPass} from '../src/lib/finite-color-pass.ts';

test('only the motorcycle cockpit bypasses bloom, including repeated vehicle switches',()=>{
 const passes:Pass[]=[],scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),bloom=new Pass();
 const compositing=addCockpitCompositing({addPass:pass=>{passes.push(pass);}},scene,camera,bloom);
 assert.equal(passes.length,4);assert.ok(passes[1] instanceof FiniteColorPass);assert.equal(passes[2],bloom);
 const bikePass=passes[3];
 for(const id of [undefined,'future-bike','future-racer','future-bike']){
  compositing.setVehicle(id);
  assert.equal(passes[0].enabled,id!=='future-bike');assert.equal(bikePass.enabled,id==='future-bike');assert.equal(passes[1].enabled,true);
  assert.equal(bloom.enabled,true);
 }
 assert.equal((passes[0] as {clearDepth?:boolean}).clearDepth,true);
 assert.ok(bikePass instanceof BikeCockpitPass);assert.equal(bikePass.target.samples,0);
 assert.equal(bikePass.clear,false);assert.equal(bikePass.needsSwap,false);
 compositing.dispose();
});

test('bike layer binds before clearing, never clears the world, and restores renderer state even on error',()=>{
 const scene=new THREE.Scene(),pass=new BikeCockpitPass(scene,new THREE.PerspectiveCamera());
 const world=new THREE.WebGLRenderTarget(1,1),write=new THREE.WebGLRenderTarget(1,1),color=new THREE.Color('#342446');
 let current:THREE.WebGLRenderTarget|null=world,clearAlpha=.7,renderCount=0,fail=false;
 const cleared:(THREE.WebGLRenderTarget|null)[]=[],rendered:(THREE.WebGLRenderTarget|null)[]=[];
 const renderer={autoClear:true,getRenderTarget:()=>current,setRenderTarget:(target:THREE.WebGLRenderTarget|null)=>{current=target;},
  getClearAlpha:()=>clearAlpha,getClearColor:(out:THREE.Color)=>out.copy(color),
  setClearColor:(value:THREE.ColorRepresentation,alpha:number)=>{color.set(value);clearAlpha=alpha;},
  clear:()=>{cleared.push(current);},render:()=>{renderCount++;rendered.push(current);if(fail)throw new Error('test render failure');}};
 pass.setSize(400,225);assert.equal(pass.target.width,400);assert.equal(pass.target.height,225);
 pass.render(renderer as unknown as THREE.WebGLRenderer,write,world);
 assert.deepEqual(cleared,[pass.target]);assert.deepEqual(rendered,[pass.target,world]);assert.equal(renderCount,2);
 assert.equal(current,world);assert.equal(renderer.autoClear,true);assert.equal(clearAlpha,.7);assert.equal(color.getHexString(),'342446');
 fail=true;assert.throws(()=>pass.render(renderer as unknown as THREE.WebGLRenderer,write,world),/test render failure/);
 assert.equal(current,world);assert.equal(renderer.autoClear,true);assert.equal(clearAlpha,.7);assert.equal(color.getHexString(),'342446');
 pass.dispose();world.dispose();write.dispose();
});
