import * as THREE from 'three';
import {createRoadMaterials,ROAD_EDGE_PROFILE,mirroredRoadEdge} from './race-road-style.ts';
import {curbIsRed} from './race-road.ts';
import {BIOME_STYLE} from './race-course.ts';
import type {RoadCourse} from './road-frame.ts';
import {NEON_CIRCUIT,coursePoint} from './circuit-course.ts';
/** Closed road, same cross-section, materials, kerbs and furniture as endless. */
export function createCircuitRoad(scene:THREE.Scene,asphalt:THREE.Material,course:RoadCourse=NEON_CIRCUIT){
 const CIRCUIT_LENGTH=course.length,circuitFrame=course.sample,circuitPoint=(s:number,o=0,h=0)=>coursePoint(course,s,o,h);
 const group=new THREE.Group();group.name='closed-neon-road';scene.add(group);
 const materials=createRoadMaterials(),{red,white,cyan,lamp,recess,cap}=materials;
 const tint=new THREE.Color(BIOME_STYLE.neon.edge);cyan.color.copy(tint).multiplyScalar(1.6);lamp.color.copy(tint).lerp(new THREE.Color('#ffffff'),.5).multiplyScalar(2);
 function strip(name:string,ends:number[],material:THREE.Material,colored=false){
  const step=colored?2:4,count=Math.ceil(CIRCUIT_LENGTH/step),positions=new Float32Array(count*18),uv=new Float32Array(count*12),colors=colored?new Float32Array(count*18):null;
  for(let i=0;i<count;i++){
   const a=i*step,b=Math.min(CIRCUIT_LENGTH,a+step),points=[circuitPoint(a,ends[0],ends[1]),circuitPoint(b,ends[0],ends[1]),circuitPoint(a,ends[2],ends[3]),circuitPoint(a,ends[2],ends[3]),circuitPoint(b,ends[0],ends[1]),circuitPoint(b,ends[2],ends[3])];
   points.forEach((p,j)=>positions.set([-p.x,p.y,p.z],i*18+j*3));
   const across=material===asphalt?4:1;uv.set([0,a/8,0,b/8,across,a/8,across,a/8,0,b/8,across,b/8],i*12);
   if(colors){const color=curbIsRed(a)?red:white;for(let j=0;j<6;j++)color.toArray(colors,i*18+j*3);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(colors)geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;group.add(mesh);return mesh;
 }
 strip('asphalt',[-10,0,10,0],asphalt);
 // Raised oval deck has a continuous retaining wall down to the infield,
 // rather than appearing to float six metres above the service areas.
 if(course.id==='jacktools-speedway'){
  const positions:number[]=[];
  for(const side of [-1,1])for(let s=0;s<CIRCUIT_LENGTH;s+=4){
   const a=circuitPoint(s,side*10.8),b=circuitPoint(Math.min(CIRCUIT_LENGTH,s+4),side*10.8);
   for(const p of [a,{...a,y:0},b,b,{...a,y:0},{...b,y:0}])positions.push(-p.x,p.y-.06,p.z);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
  const foundation=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#16283c',roughness:.9,side:THREE.DoubleSide}));foundation.name='speedway-retaining-walls';group.add(foundation);
 }

 for(const side of [-1,1])for(const profile of ROAD_EDGE_PROFILE)strip(profile.name,mirroredRoadEdge(profile.ends,side),materials[profile.material],profile.colored);
 strip('edge-light-wash-left',[-7.6,.013,-8.9,.013],materials.wash);strip('edge-light-wash-right',[7.6,.013,8.9,.013],materials.wash);
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
 function instances(name:string,material:THREE.Material,count:number,build:(i:number)=>{distance:number;offset:number;y:number;w:number;h:number;d:number}){
  const mesh=new THREE.InstancedMesh(cube,material,count);mesh.name=name;
  for(let i=0;i<count;i++){const q=build(i),p=circuitPoint(q.distance,q.offset,q.y);dummy.position.set(-p.x,p.y,p.z);dummy.rotation.set(0,-circuitFrame(q.distance).heading,-circuitFrame(q.distance).bank,'YXZ');dummy.scale.set(q.w,q.h,q.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
  group.add(mesh);return mesh;
 }
 const lamps=Math.ceil(CIRCUIT_LENGTH/24)*2;
 const post=(i:number)=>({distance:Math.floor(i/2)*24,offset:i%2?10.4:-10.4});
 instances('lamp-housings',recess,lamps,i=>({...post(i),y:1.07,w:.2,h:.45,d:.23}));
 instances('luminous-bollards',lamp,lamps,i=>({...post(i),y:1.48,w:.14,h:.49,d:.16}));
 instances('bollard-bases',cap,lamps,i=>({...post(i),y:.91,w:.32,h:.08,d:.35}));
 instances('barrier-joints',recess,Math.ceil(CIRCUIT_LENGTH/8)*2,i=>({distance:Math.floor(i/2)*8,offset:i%2?10.09:-10.09,y:.55,w:.035,h:.49,d:.065}));
 instances('lane-dashes',new THREE.MeshBasicMaterial({color:'#9bafc9'}),Math.ceil(CIRCUIT_LENGTH/16)*2,i=>({distance:Math.floor(i/2)*16+4,offset:i%2?3.33:-3.33,y:.025,w:.1,h:.02,d:3.8}));
 return {group,materials};
}
