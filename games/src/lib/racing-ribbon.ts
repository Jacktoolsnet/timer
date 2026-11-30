import * as THREE from 'three';
export type RibbonPoint={x:number;y:number;z:number};
/** Shared cross-sections, not independent rectangles. Width follows the smooth
 * path tangent, so neighbouring triangles cannot rotate away from each other. */
export function createRacingRibbon(segments:number,halfWidth=.45){
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array((segments+1)*6),colors=new Float32Array((segments+1)*6),indices=[];
 for(let i=0;i<segments;i++){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
 geometry.setIndex(indices);geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
 function update(points:readonly RibbonPoint[],closed=false){
  if(points.length!==segments+1)throw new Error('Racing ribbon needs one shared cross-section per boundary');
  for(let i=0;i<=segments;i++){
   const p=closed&&i===segments?points[0]:points[i];
   const before=points[closed&&(i===0||i===segments)?segments-1:Math.max(0,i-1)],after=points[closed&&(i===0||i===segments)?1:Math.min(segments,i+1)];
   const dx=after.x-before.x,dz=after.z-before.z,length=Math.hypot(dx,dz),rx=length>1e-8?dz/length:1,rz=length>1e-8?-dx/length:0;
   positions.set([p.x-rx*halfWidth,p.y,p.z-rz*halfWidth,p.x+rx*halfWidth,p.y,p.z+rz*halfWidth],i*6);
  }
  geometry.attributes.position.needsUpdate=true;
 }
 const red=new THREE.Color('#ff3858'),green=new THREE.Color('#45f79d'),blue=new THREE.Color('#399cff'),color=new THREE.Color();
 function pace(speed:number,targets:readonly number[],closed=false){
  if(targets.length!==segments+1)throw new Error('Racing ribbon needs a speed target per boundary');
  for(let i=0;i<=segments;i++){
   const target=targets[closed&&i===segments?0:i];
   const ratio=target>=350/3.6-.001&&speed>target?1:speed/Math.max(.01,target);
   color.copy(green);if(ratio>1.02)color.lerp(red,Math.min(1,(ratio-1.02)/.18));else if(ratio<.95)color.lerp(blue,Math.min(1,(.95-ratio)/.25));
   color.toArray(colors,i*6);color.toArray(colors,i*6+3);
  }
  geometry.attributes.color.needsUpdate=true;
 }
 return {geometry,update,pace};
}
