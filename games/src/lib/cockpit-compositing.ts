import type * as THREE from 'three';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import type {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import type {Pass} from 'three/addons/postprocessing/Pass.js';
import {BikeCockpitPass} from './bike-cockpit-pass.ts';
import {FiniteColorPass} from './finite-color-pass.ts';

/** Keep motorcycle bodywork out of the world-wide bloom filter. A near-eye
 * surface or unstable HDR pixel must not be spread across the road image.
 * Bike color/depth are also isolated from the world's multisampled buffers.
 * Both cockpit passes still use normal depth testing and the final OutputPass.
 * This isolates a suspected GPU-specific issue, not a confirmed root cause. */
export function addCockpitCompositing(composer:Pick<EffectComposer,'addPass'>,scene:THREE.Scene,camera:THREE.Camera,bloom:Pass){
 const beforeBloom=new RenderPass(scene,camera),afterBloom=new BikeCockpitPass(scene,camera);
 beforeBloom.clear=false;beforeBloom.clearDepth=true;
 afterBloom.enabled=false;
 const finiteColor=new FiniteColorPass();
 composer.addPass(beforeBloom);composer.addPass(finiteColor);composer.addPass(bloom);composer.addPass(afterBloom);
 return {dispose(){finiteColor.dispose();afterBloom.dispose();},setVehicle(id:string|undefined){
  const bike=id==='future-bike';beforeBloom.enabled=!bike;afterBloom.enabled=bike;
 }};
}
