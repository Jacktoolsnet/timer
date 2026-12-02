import {ENDLESS_ROAD_STEP} from './endless-road-surface.ts';
import {createRoadMaterials,ROAD_EDGE_PROFILE,mirroredRoadEdge} from './race-road-style.ts';
import {weatherAt} from './race-director.ts';
import * as THREE from 'three';
import {BIOME_STYLE,biomeBlend,roadBank} from './race-course.ts';
import {roadAt,ROAD_HALF_WIDTH} from './race-engine.ts';

const SEGMENT=ENDLESS_ROAD_STEP,COUNT=168;
export const curbIsRed=(s:number)=>Math.floor(s/2)%2===0;

/** Fixed-size, world-anchored road furniture; every layer shares the road's exact endpoints. */
export function createRaceRoad(scene:THREE.Scene,asphalt:THREE.Material){
 const group=new THREE.Group();group.name='neon-road';scene.add(group);
 const materials=createRoadMaterials();
 const {recess,cap,cyan,lamp,red,white,wash}=materials;
 const strips:{geometry:THREE.BufferGeometry;positions:Float32Array;ends:number[];step:number;count:number;colors?:Float32Array}[]=[];
 function strip(name:string,ends:number[],material:THREE.Material,step=SEGMENT,colored=false){
  const count=COUNT*SEGMENT/step,positions=new Float32Array(count*18),geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  const uv=new Float32Array(count*12);for(let i=0;i<count;i++)uv.set([0,0,0,1,1,0,1,0,0,1,1,1],i*12);
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  const colors=colored?new Float32Array(count*18):undefined;
  if(colors)geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.frustumCulled=false;group.add(mesh);
  strips.push({geometry,positions,ends,step,count,colors});return geometry;
 }
 const road=strip('asphalt',[-ROAD_HALF_WIDTH,0,ROAD_HALF_WIDTH,0],asphalt);
 // Identical cross-section/materials are used on closed circuits.
 for(const side of [-1,1])for(const profile of ROAD_EDGE_PROFILE)strip(profile.name,mirroredRoadEdge(profile.ends,side),materials[profile.material],profile.step??SEGMENT,profile.colored);
 strip('edge-light-wash-left',[-7.6,.013,-8.9,.013],wash);
 strip('edge-light-wash-right',[7.6,.013,8.9,.013],wash);
 const cube=new THREE.BoxGeometry(1,1,1);
 function instances(name:string,material:THREE.Material,n:number){const mesh=new THREE.InstancedMesh(cube,material,n);mesh.name=name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;group.add(mesh);return mesh;}
 const lamps=58,stems=instances('lamp-housings',recess,lamps*2),lights=instances('luminous-bollards',lamp,lamps*2),feet=instances('bollard-bases',cap,lamps*2);
 const joints=instances('barrier-joints',recess,COUNT*2),lanes=instances('lane-dashes',new THREE.MeshBasicMaterial({color:'#9bafc9'}),COUNT*2);
 const dummy=new THREE.Object3D();
 function box(mesh:THREE.InstancedMesh,i:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0,roll=0){dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,roll);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
 let lastBase=NaN,lastSeed=NaN;
 function update(distance:number,seed=8417){
  const wet=weatherAt(distance,seed).wet;wash.opacity=1+wet*.8;if(asphalt instanceof THREE.MeshStandardMaterial){asphalt.roughness=.55-wet*.32;asphalt.metalness=.3+wet*.24;}
  const base=Math.floor(distance/SEGMENT)*SEGMENT-240;
  group.position.z=base-distance;
  const tint=new THREE.Color(0,0,0);
  for(const part of biomeBlend(distance,seed))tint.add(new THREE.Color(BIOME_STYLE[part.biome].edge).multiplyScalar(part.weight));
  cyan.color.copy(tint).multiplyScalar(1.6);lamp.color.copy(tint).lerp(new THREE.Color('#ffffff'),.5).multiplyScalar(2);
  if(base===lastBase&&seed===lastSeed)return;
  lastBase=base;lastSeed=seed;
  const points=new Map<number,{x:number;y:number;cos:number;sin:number}>();
  const point=(s:number)=>{let value=points.get(s);if(!value){const p=roadAt(s,seed);const bank=roadBank(s,seed);value={x:-p.x,y:p.y,cos:Math.cos(bank),sin:Math.sin(bank)};points.set(s,value);}return value;};
  const surface=(s:number,q:number,h:number)=>{const p=point(s);return {x:p.x+q*p.cos-h*p.sin,y:p.y+q*p.sin+h*p.cos};};
  for(const item of strips){
   const {positions,ends,step,count,geometry,colors}=item;
   for(let i=0;i<count;i++){
    const s=base+i*step;
    const vertex=(at:number,q:number,h:number)=>{const p=surface(at,q,h);return [p.x,p.y,at-base];};
    const p=[...vertex(s,ends[0],ends[1]),...vertex(s+step,ends[0],ends[1]),...vertex(s,ends[2],ends[3]),...vertex(s,ends[2],ends[3]),...vertex(s+step,ends[0],ends[1]),...vertex(s+step,ends[2],ends[3])];
    positions.set(p,i*18);
    if(colors){const color=curbIsRed(s)?red:white;for(let v=0;v<6;v++)color.toArray(colors,i*18+v*3);}
   }
   geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();
   if(colors)geometry.attributes.color.needsUpdate=true;
  }
  // Asphalt texture is anchored in world distance, like the kerb stripes.
  const uv=road.attributes.uv as THREE.BufferAttribute;
  for(let i=0;i<COUNT;i++){const s=base+i*SEGMENT;uv.array.set([0,s/8,0,(s+8)/8,4,s/8,4,s/8,0,(s+8)/8,4,(s+8)/8],i*12);}uv.needsUpdate=true;
  for(let i=0;i<COUNT;i++){
   const s=base+i*SEGMENT,a=point(s),b=point(s+SEGMENT),z=s-base+4;
   const yaw=Math.atan2(b.x-a.x,8),pitch=-Math.atan2(b.y-a.y,Math.hypot(8,b.x-a.x));
   for(const side of [-1,1]){const p=surface(s,side*10.09,.55);box(joints,i*2+(side===1?1:0),p.x,p.y,s-base,.035,.49,.065,0,0,roadBank(s,seed));}
   for(let lane=0;lane<2;lane++){const p=surface(s+4,lane===0?-3.33:3.33,.025);box(lanes,i*2+lane,p.x,p.y,z,.1,.02,Math.floor(s/8)%2===0?3.8:.001,yaw,pitch,roadBank(s+4,seed));}
  }
  const lampBase=Math.floor(distance/24)*24-240;
  for(let i=0;i<lamps;i++){
   const s=lampBase+i*24,z=s-base;
   for(const side of [-1,1]){
    const index=i*2+(side===1?1:0);
    for(const [mesh,h,w,height,d] of [[stems,1.07,.2,.45,.23],[lights,1.48,.14,.49,.16],[feet,.91,.32,.08,.35]] as const){
     const p=surface(s,side*10.4,h);box(mesh,index,p.x,p.y,z,w,height,d,0,0,roadBank(s,seed));
    }
   }
  }
  for(const mesh of [stems,lights,feet,joints,lanes])mesh.instanceMatrix.needsUpdate=true;
 }
 return {group,update};
}
