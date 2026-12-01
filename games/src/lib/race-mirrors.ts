import * as THREE from 'three';
import type {Race} from './race-engine.ts';
import {roadAt} from './race-course.ts';
export const MIRROR_WIDTH=256,MIRROR_HEIGHT=112,MIRROR_INTERVAL=1/15;
/** Two fixed, low-resolution rear views. No recursive reflections or per-frame render-target allocations. */
export function createRaceMirrors(renderer:THREE.WebGLRenderer,scene:THREE.Scene,cockpit:THREE.Object3D,glass:THREE.Mesh[],heightAt:(distance:number,seed:number)=>{y:number}=roadAt,frame?:()=>{up:THREE.Vector3;forward:THREE.Vector3}){
 const views=glass.map((mesh,i)=>{
  const target=new THREE.WebGLRenderTarget(MIRROR_WIDTH,MIRROR_HEIGHT,{type:THREE.HalfFloatType,depthBuffer:true,stencilBuffer:false});
  target.texture.name=i?'right-rear-view':'left-rear-view';target.texture.generateMipmaps=false;
  const original=mesh.material,material=new THREE.MeshBasicMaterial({map:target.texture,fog:false});mesh.material=material;
  const camera=new THREE.PerspectiveCamera(35,MIRROR_WIDTH/MIRROR_HEIGHT,.15,230);camera.name=target.texture.name;
  return {mesh,target,camera,original,material,side:i===0?-1:1};
 });
 const eye=new THREE.Vector3(),aim=new THREE.Vector3();let lastTime=-Infinity,lastDistance=NaN,disposed=false;
 function update(race:Race,force=false){
  if(disposed)return false;
  if(!force&&race.elapsed>=lastTime&&race.elapsed-lastTime<MIRROR_INTERVAL&&race.distance>=lastDistance)return false;
  const previous=renderer.getRenderTarget(),visible=cockpit.visible;
  scene.updateMatrixWorld(true);cockpit.visible=false;
  try{
   const rear=heightAt(race.distance-60,race.courseSeed),here=heightAt(race.distance,race.courseSeed);
   for(const view of views){
    view.mesh.getWorldPosition(eye);view.camera.position.copy(eye);
    aim.set(eye.x+Math.sin(race.heading)*60-view.side*10,eye.y-6+THREE.MathUtils.clamp(rear.y-here.y,-4,4),eye.z-Math.cos(race.heading)*60);
    if(frame){const pose=frame(),right=new THREE.Vector3().crossVectors(pose.forward,pose.up).normalize();view.camera.up.copy(pose.up);aim.copy(eye).addScaledVector(pose.forward,-60).addScaledVector(right,view.side*10).addScaledVector(pose.up,-6);}
    view.camera.lookAt(aim);view.camera.updateMatrixWorld();
    renderer.setRenderTarget(view.target);renderer.clear();renderer.render(scene,view.camera);
   }
   lastTime=race.elapsed;lastDistance=race.distance;return true;
  }finally{cockpit.visible=visible;renderer.setRenderTarget(previous);}
 }
 function dispose(){if(disposed)return;disposed=true;for(const view of views){view.mesh.material=view.original;view.target.dispose();view.material.dispose();}}
 return {update,dispose,views};
}
