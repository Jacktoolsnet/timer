import * as THREE from 'three';
import type {RoadCourse} from './road-frame.ts';
import {coursePoint} from './circuit-course.ts';
import {createRaceSky} from './race-environment.ts';
/** Fixed, instanced architecture: no moving spectators or per-frame allocations. */
export function createSpeedwayArena(scene:THREE.Scene,course:RoadCourse){
 const group=new THREE.Group();group.name='speedway-arena';scene.add(group);
 const sky=createRaceSky(scene,true);sky.sky.material.uniforms.horizon.value.set('#292744');sky.sky.material.uniforms.zenith.value.set('#050b22');sky.sun.material.uniforms.sunColor.value.set('#ff873e');
 if(scene.fog){scene.fog.color.set('#111b32');if(scene.fog instanceof THREE.FogExp2)scene.fog.density=.00065;}
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
 const metal=new THREE.MeshStandardMaterial({color:'#293751',roughness:.65,metalness:.45});
 const concrete=new THREE.MeshStandardMaterial({color:'#46526d',roughness:.85});
 const glow=(color:string)=>new THREE.MeshBasicMaterial({color,toneMapped:false});
 const cyan=glow('#5bf4ff'),pink=glow('#ff48c6'),warm=glow('#ffc779'),white=glow('#d0e9ff');
 type Box={x:number;y:number;z:number;w:number;h:number;d:number;heading?:number;color?:THREE.Color};
 function batch(name:string,mat:THREE.Material,boxes:Box[]){
  const mesh=new THREE.InstancedMesh(cube,mat,boxes.length);mesh.name=name;
  boxes.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(0,b.heading??0,0);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(b.color)mesh.setColorAt(i,b.color);});group.add(mesh);return mesh;
 }
 const bounds=Array.from({length:200},(_,i)=>course.sample(i/200*course.length)),minX=Math.min(...bounds.map(p=>p.x)),maxX=Math.max(...bounds.map(p=>p.x)),minZ=Math.min(...bounds.map(p=>p.z)),maxZ=Math.max(...bounds.map(p=>p.z)),cx=-(minX+maxX)/2,cz=(minZ+maxZ)/2;
 batch('arena-ground',new THREE.MeshStandardMaterial({color:'#071b26',roughness:1}),[{x:cx,y:-.5,z:cz,w:maxX-minX+500,h:1,d:maxZ-minZ+500}]);
 const decks:Box[]=[],roofs:Box[]=[],edges:Box[]=[],crowd:Box[]=[],supports:Box[]=[],fences:Box[]=[],fenceWires:Box[]=[];
 const sections=Math.ceil(course.length/70),colors=['#22cbd4','#ea55c8','#6a7ae5','#ffb76a'];
 for(let section=0;section<sections;section++){
  const s=section/sections*course.length,frame=course.sample(s),yaw=-frame.heading;
  // Place stands outside the real road, but keep the architecture vertical.
  const position=(offset:number)=>coursePoint(course,s,offset);
  for(let row=0;row<8;row++){
   const p=position(36+row*5.5),height=10+row*2.7;
   decks.push({x:-p.x,y:height,z:p.z,w:5.7,h:1.2,d:64,heading:yaw});
   for(let seat=0;seat<23;seat++){
    const along=(seat-11)*2.65,q=position(36+row*5.5+(seat%3)*.35);
    const v=Math.sin(section*72.13+row*16.8+seat*9.41)*43758.54,shade=.45+(v-Math.floor(v))*.55;
    crowd.push({x:-q.x-Math.sin(frame.heading)*along,y:height+1.15,z:q.z+Math.cos(frame.heading)*along,w:.7,h:.8+(seat%3)*.12,d:.7,heading:yaw,color:new THREE.Color(colors[(section+row+seat)%4]).multiplyScalar(shade)});
   }
  }
  const roof=position(58);roofs.push({x:-roof.x,y:35.8,z:roof.z,w:54,h:.7,d:66,heading:yaw});
  const rim=position(31.3);edges.push({x:-rim.x,y:35.4,z:rim.z,w:.35,h:.35,d:66,heading:yaw});
  const back=position(80);supports.push({x:-back.x,y:18,z:back.z,w:1.2,h:36,d:1.2,heading:yaw});
  const fence=position(11.5);fences.push({x:-fence.x,y:fence.y+3,z:fence.z,w:.1,h:6,d:.1,heading:yaw});
 }
 batch('grandstand-terraces',concrete,decks);batch('magenta-grandstand-roofs',metal,roofs);batch('grandstand-led-rims',pink,edges);batch('spectator-colour-fields',glow('#ffffff'),crowd);batch('grandstand-supports',metal,supports);
 // Continuous catch-fence wires and posts above the outer barrier.
 for(let s=0;s<course.length;s+=12){
  const frame=course.sample(s),p=coursePoint(course,s,11.4);
  fences.push({x:-p.x,y:p.y+3,z:p.z,w:.1,h:6,d:.1,heading:-frame.heading});
  for(let row=1;row<=4;row++)fenceWires.push({x:-p.x,y:p.y+row*1.4,z:p.z,w:.025,h:.025,d:12.1,heading:-frame.heading});
 }
 batch('catch-fence-posts',metal,fences);batch('catch-fence-wires',glow('#486075'),fenceWires);
 const lamps:Box[]=[],heads:Box[]=[];
 for(let i=0;i<20;i++){
  const s=i/20*course.length,p=coursePoint(course,s,94),yaw=-course.sample(s).heading;
  lamps.push({x:-p.x,y:28,z:p.z,w:1.1,h:56,d:1.1});heads.push({x:-p.x,y:56,z:p.z,w:12,h:2,d:2,heading:yaw});
 }
 batch('floodlight-masts',metal,lamps);batch('floodlight-panels',white,heads);
 // Real infield scale: a separated, decorative pit lane and twelve garages.
 const pits:Box[]=[],garageLights:Box[]=[],trucks:Box[]=[],solar:Box[]=[],pitRoad:Box[]=[];
 for(let i=0;i<12;i++){
  const s=-200+i*35,p=coursePoint(course,s,-49),lane=coursePoint(course,s,-25);
  pits.push({x:-p.x,y:6,z:p.z,w:21,h:12,d:29});garageLights.push({x:-p.x-10.6,y:6,z:p.z,w:.18,h:7,d:20});
  trucks.push({x:-p.x+32,y:3,z:p.z,w:9,h:6,d:23,color:new THREE.Color(colors[i%4]).multiplyScalar(.5)});
  solar.push({x:-p.x+58,y:8,z:p.z,w:22,h:.5,d:30});
  pitRoad.push({x:-lane.x,y:.15,z:lane.z,w:11,h:.3,d:35.2});
 }
 batch('pit-lane',concrete,pitRoad);batch('team-garages',metal,pits);batch('warm-garage-doors',warm,garageLights);batch('team-transporters',new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.5}),trucks);batch('solar-canopies',glow('#173865'),solar);
 const solarLines:Box[]=[];solar.forEach(p=>{for(let i=-2;i<=2;i++)solarLines.push({...p,x:p.x+i*4,y:p.y+.3,w:.07,h:.05});});batch('solar-neon-lines',cyan,solarLines);
 batch('race-tower',metal,[{x:cx,y:23,z:cz,w:22,h:46,d:24},{x:cx,y:46,z:cz,w:32,h:2,d:34}]);
 batch('tower-led-edges',cyan,[-1,1].flatMap(a=>[-1,1].map(b=>({x:cx+a*11.1,y:24,z:cz+b*12.1,w:.2,h:44,d:.2}))));
 function sign(name:string,text:string,x:number,y:number,z:number,w:number,h:number,rotation=0){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const ctx=canvas.getContext('2d');if(!ctx)return null;
  ctx.fillStyle='#061322';ctx.fillRect(0,0,1024,512);ctx.strokeStyle='#5bf4ff';ctx.lineWidth=12;ctx.strokeRect(10,10,1004,492);ctx.textAlign='center';ctx.fillStyle='#6bf5ff';ctx.font='bold 80px monospace';
  text.split('\n').forEach((line,i,lines)=>ctx.fillText(line,512,256+(i-(lines.length-1)/2)*110));
  const texture=new THREE.CanvasTexture(canvas),mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide}));mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.y=rotation;group.add(mesh);return {mesh,canvas,ctx,texture};
 }
 // Infield activity continues around the turns, not only along pit straight.
 const service:Box[]=[],pads:Box[]=[],panelSupports:Box[]=[];
 for(const [index,s] of [650,1250,2200,2850].entries()){
  const frame=course.sample(s),p=coursePoint(course,s,-110),yaw=-frame.heading;
  pads.push({x:-p.x,y:.08,z:p.z,w:55,h:.16,d:75,heading:yaw});
  for(let i=0;i<4;i++)service.push({x:-p.x-Math.sin(frame.heading)*(i-1.5)*15,y:3,z:p.z+Math.cos(frame.heading)*(i-1.5)*15,w:8,h:6,d:12,heading:yaw,color:new THREE.Color(colors[(i+index)%4]).multiplyScalar(.45)});
  const q=coursePoint(course,s,-65);
  sign('infield-led-board-'+index,index%2?'JACKTOOLS\nSPEEDWAY':'RACE THE LINE\nJACKTOOLS',-q.x,16,q.z,54,18,yaw-Math.PI/2);
  panelSupports.push({x:-q.x,y:5,z:q.z,w:2,h:10,d:2});
 }
 batch('infield-service-aprons',new THREE.MeshStandardMaterial({color:'#152b38',roughness:.9}),pads);
 batch('infield-service-units',new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.7}),service);
 batch('infield-board-supports',metal,panelSupports);
 const board=sign('live-position-tower','JACKTOOLS\nSPEEDWAY',cx,34,cz+12.2,20,12);
 sign('tower-rear-sign','JACKTOOLS\nSPEEDWAY',cx,34,cz-12.2,20,12,Math.PI);
 sign('infield-brand','JACKTOOLS\nSPEEDWAY',cx,9,cz+150,110,35);
 let shown='';
 return {group,update(x:number,z:number,position?:number,lap?:number){sky.follow(x,0,z);const text=position===undefined?'':`POS ${position}/8\nLAP ${lap}/6`;if(board&&text!==shown){shown=text;const {ctx,texture}=board;ctx.fillStyle='#061322';ctx.fillRect(20,20,984,472);ctx.fillStyle='#6bf5ff';ctx.font='bold 94px monospace';text.split('\n').forEach((l,i)=>ctx.fillText(l,512,220+i*125));texture.needsUpdate=true;}}};
}
