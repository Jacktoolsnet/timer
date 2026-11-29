import {weatherAt} from './race-director.ts';
import * as THREE from 'three';
import {BIOME_STYLE,biomeBlend} from './race-course.ts';
import {roadAt,ROAD_HALF_WIDTH} from './race-engine.ts';

const SEGMENT=8,COUNT=168;
export const curbIsRed=(s:number)=>Math.floor(s/2)%2===0;

/** Fixed-size, world-anchored road furniture; every layer shares the road's exact endpoints. */
export function createRaceRoad(scene:THREE.Scene,asphalt:THREE.Material){
 const group=new THREE.Group();group.name='neon-road';scene.add(group);
 const metal=new THREE.MeshStandardMaterial({color:'#526984',metalness:.65,roughness:.37,side:THREE.DoubleSide});
 const recess=new THREE.MeshStandardMaterial({color:'#101d32',metalness:.5,roughness:.5,side:THREE.DoubleSide});
 const cap=new THREE.MeshStandardMaterial({color:'#8ba6bf',metalness:.65,roughness:.3,side:THREE.DoubleSide});
 const cyan=new THREE.MeshBasicMaterial({color:new THREE.Color('#00c3ef').multiplyScalar(1.6),toneMapped:false,side:THREE.DoubleSide});
 const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color('#a0faff').multiplyScalar(2)});
 const violet=new THREE.MeshBasicMaterial({color:'#862cb6',side:THREE.DoubleSide});
 const curb=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.05,roughness:.7,side:THREE.DoubleSide});
 const red=new THREE.Color('#c51c34'),white=new THREE.Color('#aab7cc');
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
 // Broad alternating kerbs, then a solid layered metal barrier. Its inner face stays
 // outside the existing physics boundary: this is a visual upgrade, not a narrower track.
 for(const side of [-1,1]){
  const edge=(a:number,y:number,b:number,h:number)=>[side*a,y,side*b,h];
  strip('red-white-kerb',edge(9.02,.045,10.1,.045),curb,2,true);
  strip('kerb-lip',edge(9.02,.005,9.02,.045),curb,2,true);
  strip('barrier-face',edge(10.12,.08,10.12,.87),metal);
  strip('barrier-top',edge(10.12,.87,10.62,.87),cap);
  strip('barrier-back',edge(10.62,.08,10.62,.87),recess);
  strip('lower-light',edge(10.105,.1,10.105,.23),cyan);
  strip('panel-seam',edge(10.10,.45,10.10,.49),recess);
  strip('cap-light',edge(10.10,.82,10.10,.855),cyan);
  strip('track-edge-light',edge(8.92,.022,9.015,.022),cyan);
  strip('outer-light',edge(10.62,.875,10.72,.875),violet);
 }
 // A soft, transparent light wash suggests reflected neon without costly mirrors.
 const pixels=new Uint8Array(64*4);
 for(let i=0;i<64;i++){const a=i*4;pixels[a]=12;pixels[a+1]=205;pixels[a+2]=240;pixels[a+3]=Math.round(70*Math.pow(i/63,3));}
 const glowTexture=new THREE.DataTexture(pixels,64,1);glowTexture.colorSpace=THREE.SRGBColorSpace;glowTexture.needsUpdate=true;
 const wash=new THREE.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
 strip('edge-light-wash-left',[-7.6,.013,-8.9,.013],wash);
 strip('edge-light-wash-right',[7.6,.013,8.9,.013],wash);
 const cube=new THREE.BoxGeometry(1,1,1);
 function instances(name:string,material:THREE.Material,n:number){const mesh=new THREE.InstancedMesh(cube,material,n);mesh.name=name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;group.add(mesh);return mesh;}
 const lamps=58,stems=instances('lamp-housings',recess,lamps*2),lights=instances('luminous-bollards',lamp,lamps*2),feet=instances('bollard-bases',cap,lamps*2);
 const joints=instances('barrier-joints',recess,COUNT*2),lanes=instances('lane-dashes',new THREE.MeshBasicMaterial({color:'#9bafc9'}),COUNT*2);
 const dummy=new THREE.Object3D();
 function box(mesh:THREE.InstancedMesh,i:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0){dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,0);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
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
  const points=new Map<number,{x:number;y:number}>();
  const point=(s:number)=>{let value=points.get(s);if(!value){const p=roadAt(s,seed);value={x:-p.x,y:p.y};points.set(s,value);}return value;};
  for(const item of strips){
   const {positions,ends,step,count,geometry,colors}=item;
   for(let i=0;i<count;i++){
    const s=base+i*step,a=point(s),b=point(s+step),z=s-base;
    const p=[a.x+ends[0],a.y+ends[1],z,b.x+ends[0],b.y+ends[1],z+step,a.x+ends[2],a.y+ends[3],z,a.x+ends[2],a.y+ends[3],z,b.x+ends[0],b.y+ends[1],z+step,b.x+ends[2],b.y+ends[3],z+step];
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
   const s=base+i*SEGMENT,a=point(s),b=point(s+SEGMENT),x=(a.x+b.x)/2,y=(a.y+b.y)/2,z=s-base+4;
   const yaw=Math.atan2(b.x-a.x,8),pitch=-Math.atan2(b.y-a.y,Math.hypot(8,b.x-a.x));
   for(const side of [-1,1])box(joints,i*2+(side===1?1:0),a.x+side*10.09,a.y+.55,s-base,.035,.49,.065);
   for(let lane=0;lane<2;lane++)box(lanes,i*2+lane,x+(lane===0?-3.33:3.33),y+.025,z,.1,.02,Math.floor(s/8)%2===0?3.8:.001,yaw,pitch);
  }
  const lampBase=Math.floor(distance/24)*24-240;
  for(let i=0;i<lamps;i++){
   const s=lampBase+i*24,p=point(s),z=s-base;
   for(const side of [-1,1]){
    const index=i*2+(side===1?1:0),x=p.x+side*10.4;
    box(stems,index,x,p.y+1.07,z,.2,.45,.23);
    box(lights,index,x,p.y+1.48,z,.14,.49,.16);
    box(feet,index,x,p.y+.91,z,.32,.08,.35);
   }
  }
  for(const mesh of [stems,lights,feet,joints,lanes])mesh.instanceMatrix.needsUpdate=true;
 }
 return {group,update};
}
