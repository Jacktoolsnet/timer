import {roadBank} from './race-course.ts';
import * as THREE from 'three';
import {roadAt} from './race-engine.ts';
import {sectionLength,type CheckpointRun} from './checkpoint-run.ts';
/** Three reusable gates: just passed, next, and following. No unbounded scene growth. */
export function createCheckpointGates(scene:THREE.Scene,label:string){
 const group=new THREE.Group();group.name='checkpoint-gates';scene.add(group);
 const metal=new THREE.MeshStandardMaterial({color:'#34465f',roughness:.32,metalness:.7});
 const dark=new THREE.MeshStandardMaterial({color:'#0a1426',roughness:.4,metalness:.55});
 const cyan=new THREE.MeshBasicMaterial({color:new THREE.Color('#15d9f3').multiplyScalar(1.8)});
 const magenta=new THREE.MeshBasicMaterial({color:new THREE.Color('#ef3db6').multiplyScalar(1.7)});
 const gold=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffcb62').multiplyScalar(1.8)});
 const cube=new THREE.BoxGeometry(1,1,1);
 const pixels=new Uint8Array(32*4*4);
 for(let y=0;y<4;y++)for(let x=0;x<32;x++){const white=(x+y)%2===0;pixels.set(white?[210,237,250,255]:[21,42,62,255],(y*32+x)*4);}
 const checker=new THREE.DataTexture(pixels,32,4);checker.colorSpace=THREE.SRGBColorSpace;checker.magFilter=THREE.NearestFilter;checker.needsUpdate=true;
 const lineMaterial=new THREE.MeshBasicMaterial({map:checker,side:THREE.DoubleSide});
 const reflection=new THREE.MeshBasicMaterial({color:'#ffc96b',transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
 const canvas=typeof document==='undefined'?null:document.createElement('canvas');
 if(canvas){
  canvas.width=1024;canvas.height=128;
  const ctx=canvas.getContext('2d');if(ctx){
   ctx.fillStyle='#081322';ctx.fillRect(0,0,1024,128);
   ctx.strokeStyle='#ffcb62';ctx.lineWidth=3;ctx.strokeRect(6,6,1012,116);
   for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#102036':'#ffda85';ctx.fillRect(20+i*17,25,17,78);ctx.fillRect(936+i*17,25,17,78);}
   ctx.font='italic bold 66px monospace';ctx.textAlign='center';ctx.fillStyle='#fff0c4';ctx.fillText(label.toUpperCase(),512,88);
  }
 }
 const texture=canvas?new THREE.CanvasTexture(canvas):null;if(texture)texture.colorSpace=THREE.SRGBColorSpace;
 const signMaterial=new THREE.MeshBasicMaterial({map:texture,color:texture?'#ffffff':'#152e43'});
 function box(parent:THREE.Group,size:number[],pos:number[],material:THREE.Material,name=''){
  const m=new THREE.Mesh(cube,material);m.name=name;m.scale.set(...size as [number,number,number]);m.position.set(...pos as [number,number,number]);parent.add(m);return m;
 }
 function strut(parent:THREE.Group,a:number[],b:number[],width:number,material:THREE.Material){
  const start=new THREE.Vector3(...a as [number,number,number]),end=new THREE.Vector3(...b as [number,number,number]),delta=end.sub(start);
  const m=box(parent,[width,delta.length(),width],start.addScaledVector(delta,.5).toArray(),material);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
 }
 const gates=Array.from({length:3},()=>{
  const gate=new THREE.Group();gate.name='checkpoint-bridge';group.add(gate);
  // Deep twin portals and cross-braced pylons: no geometry enters the driving corridor.
  for(const z of [-1.8,1.8]){
   for(const side of [-1,1]){
    box(gate,[.65,6.4,.65],[side*11.1,3.2,z],metal,'checkpoint-pylon');
    strut(gate,[side*11.1,6.2,z],[side*9.4,7.8,z],.55,metal);
    strut(gate,[side*10.78,.5,z-.36],[side*10.78,6.25,z-.36],.12,z<0?cyan:magenta);
    strut(gate,[side*10.78,6.25,z-.36],[side*9.35,7.57,z-.36],.12,z<0?cyan:magenta);
    box(gate,[1.25,.3,1.05],[side*11.1,.15,z],dark);
   }
   box(gate,[19.3,.55,.65],[0,7.8,z],metal);
   box(gate,[19.3,.12,.1],[0,7.48,z-.36],z<0?cyan:magenta);
  }
  for(const side of [-1,1]){
   box(gate,[.5,.6,4.4],[side*11.1,6.4,0],metal);
   for(let level=0;level<3;level++){
    strut(gate,[side*11.1,.6+level*1.8,-1.8],[side*11.1,2.3+level*1.8,1.8],.18,metal);
    strut(gate,[side*11.1,2.3+level*1.8,-1.8],[side*11.1,.6+level*1.8,1.8],.18,metal);
    box(gate,[.85,.13,.16],[side*11.1,1.2+level*1.8,-2.2],gold);
   }
  }
  // Main gold timing gantry, with checker wings and a legible illuminated sign.
  box(gate,[21.8,1.05,.85],[0,6.8,-1.9],dark);
  box(gate,[21.8,.12,.12],[0,7.37,-2.38],gold);
  box(gate,[21.8,.12,.12],[0,6.23,-2.38],gold);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(10.5,1.02),signMaterial);
  sign.rotation.y=Math.PI;sign.position.set(0,6.8,-2.34);gate.add(sign);
  for(const side of [-1,1]){
   const wing=new THREE.Mesh(new THREE.PlaneGeometry(3.7,.65),lineMaterial);
   wing.rotation.y=Math.PI;wing.position.set(side*8.3,6.8,-2.34);gate.add(wing);
  }
  const line=new THREE.Mesh(new THREE.PlaneGeometry(20,1.8),lineMaterial);
  line.name='checkpoint-road-line';line.rotation.x=-Math.PI/2;line.position.y=.065;gate.add(line);
  for(const z of [-1.12,1.12])box(gate,[20,.025,.12],[0,.075,z],gold,'checkpoint-timing-strip');
  const wash=new THREE.Mesh(new THREE.PlaneGeometry(20,5),reflection);
  wash.rotation.x=-Math.PI/2;wash.position.y=.035;gate.add(wash);
  return {gate};
 });
 function update(run:CheckpointRun){
  const targets=[run.previousCheckpoint,run.nextDistance,run.nextDistance+sectionLength(run.section+1)];
  gates.forEach(({gate},i)=>{
   const s=targets[i];gate.visible=s!==null&&s-run.race.distance> -35&&s-run.race.distance<1200;
   if(s===null)return;
   const p=roadAt(s,run.race.courseSeed),a=roadAt(s-1,run.race.courseSeed),b=roadAt(s+1,run.race.courseSeed);
   gate.position.set(-p.x,p.y,s-run.race.distance);
   gate.rotation.set(-Math.atan2(b.y-a.y,Math.hypot(2,b.x-a.x)),Math.atan2(a.x-b.x,2),roadBank(s,run.race.courseSeed));
  });
 }
 return {group,update};
}
