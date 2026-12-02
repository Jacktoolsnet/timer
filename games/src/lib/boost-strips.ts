import {createBonusGantries} from './bonus-gantries.ts';
import {renderedRoadSurface} from './endless-road-surface.ts';
import * as THREE from 'three';
import {roadPadsBetween,BOOST_LENGTH,BOOST_WIDTH,PAD_COLORS} from './boost-layout.ts';
import {type Race} from './race-engine.ts';

/** Twelve recycled meshes, conformed to the same curved road samples as the asphalt. */
export function createBoostStrips(scene:THREE.Scene){
 const group=new THREE.Group();group.name='boost-strips';scene.add(group);
 const gantries=createBonusGantries(scene);
 const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
 const pads=Array.from({length:12},()=>{
  const geometry=new THREE.BufferGeometry(),positions=new Float32Array(6000),colors=new Float32Array(6000);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;mesh.name='boost-pad';group.add(mesh);
  return {mesh,geometry,positions,colors};
 });
 const green=new THREE.Color(),dark=new THREE.Color(),light=new THREE.Color();
 function update(race:Race){
  const visible=roadPadsBetween(race.courseSeed,race.distance-240,race.distance+1150);
  gantries.update(race,visible);
  pads.forEach((pad,index)=>{
   const strip=visible[index];pad.mesh.visible=!!strip;if(!strip)return;
   const consumed=strip.id<=race.padLast;
   green.set(PAD_COLORS[strip.kind]).multiplyScalar(consumed?.25:1.5);dark.set(PAD_COLORS[strip.kind]).multiplyScalar(.035);light.set(PAD_COLORS[strip.kind]).lerp(new THREE.Color('#ffffff'),.6).multiplyScalar(consumed?.3:1.6);
   pad.mesh.name=strip.kind+'-pad';
   let cursor=0;
   function vertex(x:number,s:number,color:THREE.Color){
    const p=renderedRoadSurface(s,-strip.offset+x,color===dark?.06:.09,race.courseSeed);pad.positions.set([p.x,p.y,s-race.distance],cursor);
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
   function stroke(x0:number,s0:number,x1:number,s1:number,width=.16){
    const dx=x1-x0,dz=s1-s0,length=Math.hypot(dx,dz),nx=-dz/length*width/2,nz=dx/length*width/2;
    vertex(x0+nx,s0+nz,green);vertex(x1+nx,s1+nz,green);vertex(x0-nx,s0-nz,green);
    vertex(x0-nx,s0-nz,green);vertex(x1+nx,s1+nz,green);vertex(x1-nx,s1-nz,green);
   }
   function ring(cx:number,at:number,radius:number,from=0,to=Math.PI*2){
    for(let i=0;i<16;i++){const a=from+(to-from)*i/16,b=from+(to-from)*(i+1)/16;stroke(cx+Math.cos(a)*radius,at+Math.sin(a)*radius,cx+Math.cos(b)*radius,at+Math.sin(b)*radius,.19);}
   }
   // Three repeated, geometric symbols stay legible in perspective and mirrors.
   for(const at of [5,14,23]){
    const s=strip.distance+at;
    if(strip.kind==='boost')for(const side of [-1,1]){
     const x=side*(half-.4);
     stroke(x,s,0,s+2, .5);
    }else if(strip.kind==='time'){
     ring(0,s,1.5);stroke(0,s,0,s+.95,.22);stroke(0,s,.8,s-.4,.22);
     // A small plus makes the clock unmistakably a bonus, not a deadline.
     stroke(1.4,s+2,2,s+2,.16);stroke(1.7,s+1.6,1.7,s+2.4,.16);
    }else{
     // Open jaw, diagonal handle and eye: a wrench rather than a medical cross.
     ring(-.6,s+1,.65,Math.PI*.2,Math.PI*1.8);
     stroke(-.25,s+.55,1,s-1.3,.48);ring(1,s-1.3,.38);
    }
   }
   pad.geometry.setDrawRange(0,cursor/3);pad.geometry.attributes.position.needsUpdate=true;pad.geometry.attributes.color.needsUpdate=true;
   pad.mesh.userData.pad=strip;
  });
 }
 return {group,update,gantries};
}
