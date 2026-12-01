import * as THREE from 'three';
import {createRaceSky} from './race-environment.ts';
import {createNeonTerrainMaterial,createSkylineMaterial,neonTerrainHeight} from './race-landscape.ts';
import {BIOME_STYLE} from './race-course.ts';
import {circuitPoint,CIRCUIT_LENGTH} from './circuit-course.ts';
const hash=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const samples=Array.from({length:Math.ceil(CIRCUIT_LENGTH/10)},(_,i)=>circuitPoint(i*10));
/** Distance to ALL road legs, not merely one local roadside. Hills/buildings
 * must never cover the return leg of a closed course. */
export function circuitClearance(x:number,z:number){
 let squared=Infinity;for(const p of samples)squared=Math.min(squared,(x-p.x)**2+(z-p.z)**2);return Math.sqrt(squared);
}
export function circuitTerrainHeight(x:number,z:number){
 const clearance=circuitClearance(x,z),side=x>100?1:-1;
 return neonTerrainHeight(z,Math.max(10.8,clearance-32),side);
}
export function createCircuitEnvironment(scene:THREE.Scene){
 const sky=createRaceSky(scene,true),group=new THREE.Group();group.name='closed-neon-landscape';scene.add(group);
 sky.sky.material.uniforms.horizon.value.set(BIOME_STYLE.neon.horizon);sky.sky.material.uniforms.zenith.value.set(BIOME_STYLE.neon.zenith);sky.sun.material.uniforms.sunColor.value.set(BIOME_STYLE.neon.sun);
 if(scene.fog){scene.fog.color.set(BIOME_STYLE.neon.fog);if(scene.fog instanceof THREE.FogExp2)scene.fog.density=.0011;}
 const terrainMaterial=createNeonTerrainMaterial(),near=new THREE.Color(BIOME_STYLE.neon.near),far=new THREE.Color(BIOME_STYLE.neon.far);
 const size=384,step=24,origin=-1920,vertices=new Map<string,{p:number[];neon:number[]}>();
 function vertex(x:number,z:number){
  const key=x+':'+z;let value=vertices.get(key);if(value)return value;
  const q=circuitClearance(x,z),side=x>100?1:-1,height=neonTerrainHeight(z,Math.max(10.8,q-32),side),color=near.clone().lerp(far,THREE.MathUtils.smoothstep(q,90,190)).multiplyScalar(.8+.2*Math.sin(z/130+q/80)**2);
  value={p:[-x,height,z],neon:color.toArray()};vertices.set(key,value);return value;
 }
 // Fixed chunks let the GPU cull off-screen terrain, also in the rear mirrors.
 for(let gz=0;gz<10;gz++)for(let gx=0;gx<10;gx++){
  const positions:number[]=[],neon:number[]=[],bary:number[]=[];
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const x=origin+gx*size+i*step,z=origin+gz*size+j*step;
   for(const [k,[dx,dz]] of [[0,0],[0,step],[step,0],[step,0],[0,step],[step,step]].entries()){
    const v=vertex(x+dx,z+dz);positions.push(...v.p);neon.push(...v.neon);bary.push(k%3===0?1:0,k%3===1?1:0,k%3===2?1:0);
   }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('neon',new THREE.Float32BufferAttribute(neon,3));geometry.setAttribute('barycentric',new THREE.Float32BufferAttribute(bary,3));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,terrainMaterial);mesh.name='rounded-neon-hills';group.add(mesh);
 }
 const cityCount=120,cityGeometry=new THREE.BoxGeometry(1,1,1),sizes=new Float32Array(cityCount*2),tints=new Float32Array(cityCount*3),seeds=new Float32Array(cityCount);
 cityGeometry.setAttribute('facadeSize',new THREE.InstancedBufferAttribute(sizes,2));cityGeometry.setAttribute('facadeTint',new THREE.InstancedBufferAttribute(tints,3));cityGeometry.setAttribute('facadeSeed',new THREE.InstancedBufferAttribute(seeds,1));
 const city=new THREE.InstancedMesh(cityGeometry,createSkylineMaterial(),cityCount);city.name='neon-skyline';group.add(city);
 const aerials=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#ffffff'}),cityCount);aerials.name='skyline-aerials';group.add(aerials);
 const dummy=new THREE.Object3D(),colors=['#e61bb4','#00cce9','#7451eb'];
 for(let i=0;i<cityCount;i++){
  // Match the endless opening's 150–395 m roadside skyline rather than a
  // distant uniform ring. Folded road legs still get a clear safety corridor.
  const side=i%2?1:-1,p=circuitPoint(i/cityCount*CIRCUIT_LENGTH,side*(150+hash(i+10)*245));let {x,z}=p;
  if(circuitClearance(x,z)<90){const angle=i/cityCount*Math.PI*2,radius=750+hash(i+10)*110;x=100+Math.sin(angle)*radius;z=Math.cos(angle)*radius;}
  const h=(24+hash(i+20)**1.6*104)*.8,w=(5+hash(i+30)*9)*.8,ground=Math.max(3,circuitTerrainHeight(x,z)*.15)-.2;
  const color=new THREE.Color(colors[i%3]);sizes.set([w,h],i*2);color.toArray(tints,i*3);seeds[i]=hash(i+40)*70;
  dummy.position.set(-x,ground+h/2,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,w);dummy.updateMatrix();city.setMatrixAt(i,dummy.matrix);
  const aerialHeight=2+hash(i+50)*8;dummy.position.y=ground+h+aerialHeight/2;dummy.scale.set(.12,aerialHeight,.12);dummy.updateMatrix();aerials.setMatrixAt(i,dummy.matrix);aerials.setColorAt(i,color.multiplyScalar(1.4));
 }
 // As in endless mode, the skyline emerges in layers behind the foothills.
 city.instanceMatrix.needsUpdate=true;aerials.instanceMatrix.needsUpdate=true;
 return {group,sky,update(x:number,z:number,_position?:number,_lap?:number){sky.follow(x,0,z);}};
}
