import {endlessSurface} from './race-course.ts';
import * as THREE from 'three';
import {boostPadsBetween,BOOST_LENGTH,BOOST_WIDTH} from './boost-layout.ts';
import {type Race} from './race-engine.ts';

/** Six recycled meshes, conformed to the same curved road samples as the asphalt. */
export function createBoostStrips(scene:THREE.Scene){
 const group=new THREE.Group();group.name='boost-strips';scene.add(group);
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
 const pads=Array.from({length:6},()=>{
  const geometry=new THREE.BufferGeometry(),positions=new Float32Array(1800),colors=new Float32Array(1800);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.name='boost-pad';group.add(mesh);
  return {mesh,geometry,positions,colors};
 });
 const green=new THREE.Color('#a8ff38').multiplyScalar(1.5),dark=new THREE.Color('#15381e'),light=new THREE.Color('#e5ffa1').multiplyScalar(1.6);
 function update(race:Race){
  const visible=boostPadsBetween(race.courseSeed,race.distance-240,race.distance+1150);
  pads.forEach((pad,index)=>{
   const strip=visible[index];pad.mesh.visible=!!strip;if(!strip)return;
   let cursor=0;
   function vertex(x:number,s:number,color:THREE.Color){
    const p=endlessSurface(s,-strip.offset+x,color===dark?.06:.09,race.courseSeed);pad.positions.set([p.x,p.y,s-race.distance],cursor);
    pad.colors.set([color.r,color.g,color.b],cursor);cursor+=3;
   }
   function quad(x0:number,s0:number,x1:number,s1:number,color:THREE.Color){
    vertex(x0,s0,color);vertex(x0,s1,color);vertex(x1,s0,color);
    vertex(x1,s0,color);vertex(x0,s1,color);vertex(x1,s1,color);
   }
   const half=BOOST_WIDTH/2;
   for(let z=0;z<BOOST_LENGTH;z+=2){
    const s=strip.distance+z;
    quad(-half,s,half,s+2,dark);
    for(const side of [-1,1])quad(side*half-.07,s,side*half+.07,s+2,green);
   }
   quad(-half,strip.distance,half,strip.distance+.18,light);
   quad(-half,strip.distance+BOOST_LENGTH-.18,half,strip.distance+BOOST_LENGTH,light);
   // Repeated forward-pointing chevrons, not a full-width road marking.
   for(let z=3;z<BOOST_LENGTH-2;z+=5){
    const s=strip.distance+z;
    for(const side of [-1,1]){
     const x=side*(half-.4);
     vertex(x,s,green);vertex(0,s+1.9,green);vertex(x,s+.9,green);
     vertex(x,s+.9,green);vertex(0,s+1.9,green);vertex(0,s+2.8,green);
    }
   }
   pad.geometry.setDrawRange(0,cursor/3);pad.geometry.attributes.position.needsUpdate=true;pad.geometry.attributes.color.needsUpdate=true;
   pad.mesh.userData.pad=strip;
  });
 }
 return {group,update};
}
