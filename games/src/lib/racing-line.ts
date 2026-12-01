import {roadBank} from './race-course.ts';
import * as THREE from 'three';
import {guideSample} from './driving-guide.ts';
import {createRacingRibbon} from './racing-ribbon.ts';
import type {Race} from './race-engine.ts';
export function createRacingLine(scene:THREE.Scene){
 const count=214,step=2,ribbon=createRacingRibbon(count,.45);
 const mesh=new THREE.Mesh(ribbon.geometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));
 mesh.name='optional-racing-line';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 let lastBase=NaN,lastSeed=NaN,targets:number[]=[];
 function update(race:Race,enabled:boolean){
  mesh.visible=enabled;if(!enabled)return;
  const base=Math.floor(race.distance/step)*step-8;mesh.position.z=base-race.distance;
  if(base!==lastBase||race.courseSeed!==lastSeed){
   const samples=Array.from({length:count+1},(_,i)=>guideSample(base+i*step,0,race.courseSeed));
   ribbon.update(samples.map((p,i)=>({x:p.x,y:p.y,z:i*step})));
   const positions=ribbon.geometry.attributes.position;
   for(let i=0;i<=count;i++){const bank=roadBank(base+i*step,race.courseSeed),p=samples[i];for(let side=0;side<2;side++)positions.setY(i*2+side,p.y+(positions.getX(i*2+side)-p.x)*Math.tan(bank));}positions.needsUpdate=true;
   targets=samples.map(p=>p.target);lastBase=base;lastSeed=race.courseSeed;
  }
  ribbon.pace(race.speed,targets);
 }
 return {mesh,update};
}
