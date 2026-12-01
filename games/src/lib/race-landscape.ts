import {biomeBlend,biomeAt,BIOME_STYLE,roadBank} from './race-course.ts';
import * as THREE from 'three';
import {roadAt} from './race-engine.ts';
const hash=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const COLUMNS=[10.8,16,24,34,48,66,90,120,160,210,270,340,430,540];
const ROWS=80,STEP=20;
/** Continuous terrain outside the barriers; gentle near hills and a broader far ridge. */
function neonRelief(s:number,lateral:number,side:number){
 const q=Math.abs(lateral);
 const hills=(2+5*(.5+.5*Math.sin(s/95+side*1.4)) +1.4*Math.sin(s/43+q/52))*Math.exp(-(((q-62-18*Math.sin(s/140+side))/75)**2));
 const ridge=(14+20*(.5+.5*Math.sin(s/147+side*2.1))+8*Math.abs(Math.sin(s/73+side)))*Math.exp(-(((q-235-60*Math.sin(s/210+side))/110)**2));
 // Overlapping rounded peaks create separate silhouettes, not a continuous wall.
 let peaks=0;const cell=Math.floor(s/180);
 for(let i=cell-1;i<=cell+1;i++){
  const seed=i+side*97,centre=i*180+35+hash(seed+300)*95;
  const across=300+hash(seed+400)*150,height=46+hash(seed+500)*70;
  peaks+=height*Math.exp(-(((s-centre)/72)**2+((q-across)/95)**2));
 }
 return Math.max(1,hills)+ridge*.55+peaks;
}

export function neonTerrainHeight(s:number,lateral:number,side:number){
 const rise=1-Math.exp(-Math.max(0,Math.abs(lateral)-10.8)/32);return -1.8+rise*neonRelief(s,lateral,side);
}
export function terrainHeight(s:number,lateral:number,side:number,seed=8417){
 const q=Math.abs(lateral),rise=1-Math.exp(-Math.max(0,q-10.8)/32),original=neonRelief(s,lateral,side);
 let height=0;
 for(const part of biomeBlend(s,seed)){
  let h=original;
  if(part.biome==='city'||part.biome==='harbor'||part.biome==='canyon'||part.biome==='energy')h=1.5+Math.sin(s/180)*.6;
  if(part.biome==='harbor'&&side<0)h+=(-10-h)*THREE.MathUtils.smoothstep(q,75,100);
  if(part.biome==='mountains')h=original*1.8+12+18*Math.abs(Math.sin(s/150+side));
  if(part.biome==='tunnel')h=(original+42)*THREE.MathUtils.smoothstep(q,14,45);
  if(part.biome==='coast')h=side<0?-9:original*1.4+12;
  if(part.biome==='desert')h=5+12*Math.sin(s/160+q/95)**2+22*Math.exp(-(((q-250)/110)**2));
  if(part.biome==='forest')h=original*.45+3;
  height+=part.weight*h;
 }
 return -1.8+rise*height+side*10.8*Math.sin(roadBank(s,seed))*Math.exp(-Math.max(0,q-10.8)/25);
}
const fogVertex=`#include <fog_pars_vertex>`;
const fogFragment=`#include <fog_pars_fragment>`;
const finish=`#include <fog_fragment>
 #include <tonemapping_fragment>
 #include <colorspace_fragment>`;

export function createNeonTerrainMaterial(){
 return new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:true,uniforms:THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  vertexShader:`attribute vec3 barycentric;attribute vec3 neon;varying vec3 vBary;varying vec3 vNeon;varying vec3 vNormal;varying float vDepth;
   ${fogVertex}
   void main(){vBary=barycentric;vNeon=neon;vNormal=normal;vec4 mvPosition=modelViewMatrix*vec4(position,1.);vDepth=length(mvPosition.xyz);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`varying vec3 vBary;varying vec3 vNeon;varying vec3 vNormal;varying float vDepth;
   ${fogFragment}
   void main(){
    vec3 aa=fwidth(vBary);vec3 edges=smoothstep(aa*.25,aa*1.05,vBary);
    float wire=(1.-min(min(edges.x,edges.y),edges.z))*(1.-smoothstep(250.,1100.,vDepth));
    float shade=.65+.35*max(0.,dot(normalize(vNormal),normalize(vec3(-.3,1.,.2))));
    vec3 ground=mix(vec3(.012,.012,.035),vec3(.028,.009,.044),vNeon.r)*shade;
    gl_FragColor=vec4(ground+vNeon*wire*1.1,1.);
    ${finish}
   }`,
 });
}
export function createSkylineMaterial(){
 return new THREE.ShaderMaterial({fog:true,uniforms:THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
  vertexShader:`attribute vec2 facadeSize;attribute vec3 facadeTint;attribute float facadeSeed;
   varying vec2 vUv;varying vec2 vSize;varying vec3 vTint;varying vec3 vNormal;varying float vSeed;
   ${fogVertex}
   void main(){vUv=uv;vSize=facadeSize;vTint=facadeTint;vNormal=normal;vSeed=facadeSeed;
    vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`varying vec2 vUv;varying vec2 vSize;varying vec3 vTint;varying vec3 vNormal;varying float vSeed;
   ${fogFragment}
   float rand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+vSeed)*43758.5453);}
   void main(){
    vec2 cell=vUv*vSize/vec2(1.75,2.5),f=fract(cell);
    float window=step(.18,f.x)*step(f.x,.6)*step(.25,f.y)*step(f.y,.48)*step(.4,rand(floor(cell)));
    float rim=1.-smoothstep(.04,.18,min(vUv.x,1.-vUv.x)*vSize.x);
    float crown=1.-smoothstep(.06,.25,(1.-vUv.y)*vSize.y);
    float bands=1.-smoothstep(.025,.13,abs(fract(vUv.y*vSize.y/12.+vSeed)-.5)*12.);
    float wall=1.-abs(vNormal.y);
    vec3 dark=vec3(.012,.019,.042)*( .65+.35*max(0.,vNormal.x));
    gl_FragColor=vec4(dark+vTint*(rim*1.6+crown*1.8+window*.8+bands*.5)*wall,1.);
    ${finish}
   }`,
 });
}

/** Bounded, world-anchored terrain and skyline. Geometry updates only at chunk boundaries. */
export function createLandscape(scene:THREE.Scene){
 const group=new THREE.Group();group.name='neon-landscape';scene.add(group);
 const terrainMaterial=createNeonTerrainMaterial();
 const terrain=[-1,1].map(side=>{
  const count=ROWS*(COLUMNS.length-1)*6,geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage));
  const bary=new Float32Array(count*3);for(let i=0;i<count;i++)bary[i*3+i%3]=1;
  geometry.setAttribute('barycentric',new THREE.BufferAttribute(bary,3));
  geometry.setAttribute('neon',new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage));
  const mesh=new THREE.Mesh(geometry,terrainMaterial);mesh.name=side<0?'right-neon-hills':'left-neon-hills';mesh.frustumCulled=false;group.add(mesh);return {side,geometry};
 });
 const cityCount=72,cityGeometry=new THREE.BoxGeometry(1,1,1);
 const sizes=new Float32Array(cityCount*2),tints=new Float32Array(cityCount*3),seeds=new Float32Array(cityCount);
 cityGeometry.setAttribute('facadeSize',new THREE.InstancedBufferAttribute(sizes,2).setUsage(THREE.DynamicDrawUsage));
 cityGeometry.setAttribute('facadeTint',new THREE.InstancedBufferAttribute(tints,3).setUsage(THREE.DynamicDrawUsage));
 cityGeometry.setAttribute('facadeSeed',new THREE.InstancedBufferAttribute(seeds,1).setUsage(THREE.DynamicDrawUsage));
 const cityMaterial=createSkylineMaterial();
 const city=new THREE.InstancedMesh(cityGeometry,cityMaterial,cityCount);city.name='neon-skyline';city.instanceMatrix.setUsage(THREE.DynamicDrawUsage);city.frustumCulled=false;group.add(city);
 const aerials=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#ffffff'}),cityCount);aerials.name='skyline-aerials';aerials.instanceMatrix.setUsage(THREE.DynamicDrawUsage);aerials.frustumCulled=false;group.add(aerials);
 const cyan=new THREE.Color('#00cce9'),pink=new THREE.Color('#e61bb4'),purple=new THREE.Color('#7451eb');
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 let lastTerrain=NaN,lastCity=NaN,lastCityOrigin=NaN,lastSeed=NaN;
 function update(distance:number,seed=8417){
  if(seed!==lastSeed){lastTerrain=lastCity=lastCityOrigin=NaN;lastSeed=seed;}
  const base=Math.floor(distance/STEP)*STEP;
  group.position.z=base-distance;
  if(base!==lastTerrain){
   for(const {side,geometry} of terrain){
    const positions=geometry.attributes.position.array as Float32Array,neon=geometry.attributes.neon.array as Float32Array;let index=0;
    const vertices=new Map<string,{position:number[];color:number[]}>();
    function vertex(s:number,q:number){
     const key=s+':'+q,cached=vertices.get(key);
     if(cached){positions.set(cached.position,index);neon.set(cached.color,index);index+=3;return;}
     const p=roadAt(s,seed);positions.set([-p.x+side*q,p.y+terrainHeight(s,q,side,seed),s-base],index);
     const far=THREE.MathUtils.smoothstep(q,90,190);
     color.setRGB(0,0,0);
     for(const part of biomeBlend(s,seed)){
      const style=BIOME_STYLE[part.biome],tone=new THREE.Color(style.near).lerp(new THREE.Color(style.far),far);
      color.add(tone.multiplyScalar(part.weight));
     }
     color.multiplyScalar(.8+.2*Math.sin(s/130+q/80)**2);color.toArray(neon,index);vertices.set(key,{position:Array.from(positions.slice(index,index+3)),color:color.toArray()});index+=3;
    }
    for(let row=0;row<ROWS;row++)for(let column=0;column<COLUMNS.length-1;column++){
     const s=base-240+row*STEP,a=COLUMNS[column],b=COLUMNS[column+1];
     vertex(s,a);vertex(s+STEP,a);vertex(s,b);vertex(s,b);vertex(s+STEP,a);vertex(s+STEP,b);
    }
    geometry.attributes.position.needsUpdate=true;geometry.attributes.neon.needsUpdate=true;geometry.computeVertexNormals();
   }
   lastTerrain=base;
  }
  // Instance positions share the terrain group's moving origin, but the city
  // itself only recycles every 84 m, safely beyond the visible foreground.
  const cityBase=Math.floor(distance/84)*84;
  if(cityBase!==lastCity||base!==lastCityOrigin){
   for(let i=0;i<cityCount;i++){
    const row=Math.floor(i/4),col=i%4,s=cityBase-252+row*84,lot=Math.floor(s/84)*7+col*73;
    const biome=biomeAt(s,seed),side=col%2===0?-1:1;
    const urban=biome==='city',port=biome==='harbor';
    const q=urban?24+Math.floor(col/2)*25+hash(lot+10)*12:port?48+Math.floor(col/2)*45:150+hash(lot+10)*245;
    const p=roadAt(s,seed);
    const h=urban?28+hash(lot+20)*85:port?6+hash(lot+20)*7:24+hash(lot+20)**1.6*104;
    const w=urban?9+hash(lot+30)*9:port?15+hash(lot+30)*12:5+hash(lot+30)*9;
    const ground=p.y+(urban||port?-1.2:Math.max(3,terrainHeight(s,q,side,seed)*.15)-.2),x=-p.x+side*q,z=s-base;
    const skyline=urban||port?1:biome==='neon'?.8:0;dummy.position.set(x,ground+h*skyline/2,z);dummy.rotation.set(0,0,0);
    dummy.scale.set(w*skyline,h*skyline,w*skyline);dummy.updateMatrix();city.setMatrixAt(i,dummy.matrix);
    sizes.set([w,h],i*2);seeds[i]=hash(lot+40)*70;
    color.copy(lot%3===0?pink:lot%3===1?cyan:purple);color.toArray(tints,i*3);
    const aerialHeight=2+hash(lot+50)*8;
    dummy.position.set(x,ground+(h+aerialHeight/2)*skyline,z);dummy.scale.set(.12*skyline,aerialHeight*skyline,.12*skyline);dummy.updateMatrix();aerials.setMatrixAt(i,dummy.matrix);aerials.setColorAt(i,color.clone().multiplyScalar(1.4));
   }
   city.instanceMatrix.needsUpdate=true;aerials.instanceMatrix.needsUpdate=true;if(aerials.instanceColor)aerials.instanceColor.needsUpdate=true;
   for(const name of ['facadeSize','facadeTint','facadeSeed'])cityGeometry.attributes[name].needsUpdate=true;
   lastCity=cityBase;lastCityOrigin=base;
  }
 }
 return {group,update};
}
