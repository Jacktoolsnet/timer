import type * as THREE from 'three';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import type {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import type {Pass} from 'three/addons/postprocessing/Pass.js';

/** Keep motorcycle bodywork out of the world-wide bloom filter. A near-eye
 * surface or unstable HDR pixel must not be spread across the road image.
 * Both cockpit passes still use normal depth testing and the final OutputPass.
 * This isolates a suspected GPU-specific issue, not a confirmed root cause. */
export function addCockpitCompositing(composer:Pick<EffectComposer,'addPass'>,scene:THREE.Scene,camera:THREE.Camera,bloom:Pass){
 const beforeBloom=new RenderPass(scene,camera),afterBloom=new RenderPass(scene,camera);
 for(const pass of [beforeBloom,afterBloom]){pass.clear=false;pass.clearDepth=true;}
 afterBloom.enabled=false;
 composer.addPass(beforeBloom);composer.addPass(bloom);composer.addPass(afterBloom);
 return {setVehicle(id:string|undefined){
  const bike=id==='future-bike';beforeBloom.enabled=!bike;afterBloom.enabled=bike;
 }};
}
