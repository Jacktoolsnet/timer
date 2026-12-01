import {createEnergyColumnMaterial} from './energy-columns.ts';
import * as THREE from 'three';
import {biomeAt,endlessSurface,roadAt,REGION_LENGTH} from './race-course.ts';
import {createSkylineMaterial} from './race-landscape.ts';
const hash=(n:number)=>{const v=Math.sin(n*81.73+19.2)*43871.35;return v-Math.floor(v);};
/** Conservative façade envelope across a whole lot, including the raised outside
 * edge. Even on the sharpest bend, architecture stays outside the guardrails. */
export function roadsideLot(s:number,side:number,halfDepth:number,seed=8417){
 const points=[-halfDepth,0,halfDepth].map(d=>endlessSurface(s+d,side*14,0,seed));
 return {x:side<0?Math.min(...points.map(p=>p.x)):Math.max(...points.map(p=>p.x)),y:Math.max(...points.map(p=>p.y))};
}
/** Fixed instance budgets: close architecture, light columns and light veins have no
 * per-frame allocations and no additional shadow maps or point lights. */
export function createBankedScenery(scene:THREE.Scene){
 const group=new THREE.Group();group.name='banked-habitats';scene.add(group);
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),color=new THREE.Color();
 function pool(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,capacity:number){
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);mesh.name=name;mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);return {mesh,capacity,used:0};
 }
 const capacity=160,facades=cube.clone(),sizes=new Float32Array(capacity*2),tints=new Float32Array(capacity*3),seeds=new Float32Array(capacity);
 facades.setAttribute('facadeSize',new THREE.InstancedBufferAttribute(sizes,2));facades.setAttribute('facadeTint',new THREE.InstancedBufferAttribute(tints,3));facades.setAttribute('facadeSeed',new THREE.InstancedBufferAttribute(seeds,1));
 const towers=pool('canyon-glass-towers',facades,createSkylineMaterial(),capacity);
 const structure=pool('habitat-architecture',cube,new THREE.MeshStandardMaterial({color:'#ffffff',metalness:.65,roughness:.36}),600);
 const veins=pool('habitat-light-veins',cube,new THREE.MeshBasicMaterial({color:'#ffffff'}),1600);
 const rings=pool('energy-crowns',new THREE.TorusGeometry(3,.09,4,20),new THREE.MeshBasicMaterial({color:'#ffffff'}),100);
 const columnGeometry=new THREE.CylinderGeometry(1,1,1,12),phases=new Float32Array(100),columnMaterial=createEnergyColumnMaterial();
 columnGeometry.setAttribute('energyPhase',new THREE.InstancedBufferAttribute(phases,1));
 const columns=pool('energy-light-columns',columnGeometry,columnMaterial,100);
 const pools=[towers,structure,veins,rings,columns];type Pool=typeof structure;
 function box(pool:Pool,x:number,y:number,z:number,w:number,h:number,d:number,tint:string,rotation=0){
  if(pool.used>=pool.capacity)throw new Error('Banked scenery instance budget exceeded');
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,rotation);dummy.updateMatrix();pool.mesh.setMatrixAt(pool.used,dummy.matrix);
  color.set(tint);pool.mesh.setColorAt(pool.used,color);pool.used++;
 }
 function beam(pool:Pool,a:THREE.Vector3,b:THREE.Vector3,width:number,tint:string){
  if(pool.used>=pool.capacity)throw new Error('Banked scenery beam budget exceeded');
  const delta=b.clone().sub(a);dummy.position.copy(a).addScaledVector(delta,.5);dummy.scale.set(width,delta.length(),width);dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());dummy.updateMatrix();
  pool.mesh.setMatrixAt(pool.used,dummy.matrix);color.set(tint);pool.mesh.setColorAt(pool.used,color);pool.used++;
 }
 let lastBase=NaN,lastSeed=NaN;
 function update(distance:number,seed=8417,elapsed=0){
  columnMaterial.uniforms.elapsed.value=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
  const base=Math.floor(distance/20)*20;group.position.z=base-distance;if(base===lastBase&&seed===lastSeed)return;
  lastBase=base;lastSeed=seed;pools.forEach(pool=>pool.used=0);
  const start=Math.floor((base-240)/32)*32;
  for(let row=0;row<48;row++){
   const s=start+row*32,biome=biomeAt(s,seed),local=((s%REGION_LENGTH)+REGION_LENGTH)%REGION_LENGTH;
   if((biome!=='canyon'&&biome!=='energy')||local<80||local>REGION_LENGTH-80)continue;
   const lot=Math.floor(s/32),z=s-base,road=roadAt(s,seed);
   for(const side of [-1,1]){
    const near=roadsideLot(s,side,13,seed),accent=(lot+side)%3===0?'#ec51ff':'#46e5ff';
    if(biome==='canyon'){
     // A regular opening forms small plazas instead of a continuous opaque wall.
     const plaza=((lot%7)+7)%7===0,w=plaza?13:10+hash(lot+side*97)*9,h=38+hash(lot+side*41)*63;
     const x=near.x+side*(w/2+(plaza?12:1.5)),bottom=road.y-13,index=towers.used;
     box(towers,x,bottom+h/2,z,w,h,24,accent);
     sizes.set([w,h],index*2);color.set(accent).toArray(tints,index*3);seeds[index]=hash(lot+side)*80;
     box(structure,x,near.y-2,z,w+1,4,25,'#14283e');
     for(const edge of [-1,1])box(veins,x+edge*w*.49,bottom+h/2,z-12.1,.12,h,.12,accent);
     for(const level of [8,19,30])box(veins,x,near.y+level,z-12.15,w,.12,.13,accent);
     // Luminous façade on the road-facing side, visible when passing beside it.
     for(const level of [5,14,25])box(veins,x-side*w*.51,near.y+level,z,.12,.12,24,accent);
    }else{
     const x=near.x+side*(3+hash(lot+side*17)*3),ground=near.y+.2,h=24+hash(lot+side*73)*17;
     phases[columns.used]=lot*.37+side*.8+hash(seed)*6;
     box(columns,x,ground+h/2,z,.85,h,.85,'#ffffff');
     // Dark collars frame a continuous light shaft, with no branches or canopy.
     for(const y of [ground+.35,ground+h-.35])box(structure,x,y,z,2.1,.55,2.1,'#21364e');
     box(rings,x,ground+h+1,z,.65,.65,.65,lot%2?'#8f79ff':'#56ffcf');
     // Low illuminated foundation gives the pillars physical weight.
     box(structure,x,near.y-1,z,4,2,4,'#1b3148');box(veins,x,near.y+.05,z,4,.1,4,'#38d9bc');
    }
   }
   // Sparse elevated connections leave a generous, visibly clear driving corridor.
   if(lot%5===0){
    const left=roadsideLot(s,-1,13,seed),right=roadsideLot(s,1,13,seed),width=right.x-left.x+8,mid=(right.x+left.x)/2,y=Math.max(left.y,right.y)+18;
    if(biome==='canyon'){
     box(structure,mid,y,z,width,2.1,4,'#152c49');
     for(const dz of [-2.05,2.05])box(veins,mid,y-.9,z+dz,width,.13,.13,'#ed69ff');
    }else{
     const a=new THREE.Vector3(left.x-3,y-3,z),b=new THREE.Vector3(mid,y+2,z),c=new THREE.Vector3(right.x+3,y-3,z);
     beam(structure,a,b,.35,'#253f51');beam(structure,b,c,.35,'#253f51');beam(veins,a,b,.12,'#74fbd9');beam(veins,b,c,.12,'#a78aff');
    }
   }
  }
  for(const pool of pools){pool.mesh.count=pool.used;pool.mesh.instanceMatrix.needsUpdate=true;if(pool.mesh.instanceColor)pool.mesh.instanceColor.needsUpdate=true;}
  columnGeometry.attributes.energyPhase.needsUpdate=true;
  for(const name of ['facadeSize','facadeTint','facadeSeed'])facades.attributes[name].needsUpdate=true;
 }
 return {group,update};
}
