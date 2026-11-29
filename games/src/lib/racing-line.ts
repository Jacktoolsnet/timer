import * as THREE from 'three';
import {guideSample,paceRatio} from './driving-guide.ts';
import type {Race} from './race-engine.ts';
export function createRacingLine(scene:THREE.Scene){
 const count=84,positions=new Float32Array(count*18),colors=new Float32Array(count*18),geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
 mesh.name='optional-racing-line';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 const red=new THREE.Color('#ff3858'),green=new THREE.Color('#45f79d'),blue=new THREE.Color('#399cff'),color=new THREE.Color();
 let lastBase=NaN,lastSeed=NaN;let samples:ReturnType<typeof guideSample>[]=[];
 function update(race:Race,enabled:boolean){
  mesh.visible=enabled;if(!enabled)return;
  const base=Math.floor(race.distance/5)*5+5;mesh.position.z=base-race.distance;
  if(base!==lastBase||race.courseSeed!==lastSeed){samples=Array.from({length:count+1},(_,i)=>guideSample(base+i*5,0,race.courseSeed));lastBase=base;lastSeed=race.courseSeed;}
  for(let i=0;i<count;i++){
   const a=samples[i],b=samples[i+1],z=i*5,width=.48;
   // 4 m luminous dashes, 1 m gaps; follows elevation and the seeded driving corridor.
   const end={x:a.x+(b.x-a.x)*.8,y:a.y+(b.y-a.y)*.8};
   positions.set([a.x-width,a.y,z,end.x-width,end.y,z+4,a.x+width,a.y,z,a.x+width,a.y,z,end.x-width,end.y,z+4,end.x+width,end.y,z+4],i*18);
   const ratio=paceRatio(race.speed,a.target);
   color.copy(green);if(ratio>1.02)color.lerp(red,Math.min(1,(ratio-1.02)/.18));else if(ratio<.95)color.lerp(blue,Math.min(1,(.95-ratio)/.25));
   for(let j=0;j<6;j++)color.toArray(colors,i*18+j*3);
  }
  geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;
 }
 return {mesh,update};
}
