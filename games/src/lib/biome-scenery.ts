import * as THREE from 'three';
import {biomeAt,biomeBlend,REGION_LENGTH} from './race-course.ts';
import {terrainHeight} from './race-landscape.ts';
import {roadAt} from './race-engine.ts';
const hash=(n:number)=>{const x=Math.sin(n*127.1+78.2)*43758.5453;return x-Math.floor(x);};
const profile=[[-13,0],[-13,5],[-9,10],[9,10],[13,5],[13,0]];
export function insideTunnel(s:number,seed=8417){
 const local=((s%REGION_LENGTH)+REGION_LENGTH)%REGION_LENGTH;
 return biomeAt(s,seed)==='tunnel'&&local>=160&&local<REGION_LENGTH-160;
}
/** All roadside furniture is instanced and recycled in a fixed 1.3 km window. */
export function createBiomeScenery(scene:THREE.Scene){
 const group=new THREE.Group();group.name='biome-scenery';scene.add(group);
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D(),color=new THREE.Color();
 const standard=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.65,metalness:.25});
 const glow=new THREE.MeshBasicMaterial({color:'#ffffff'});
 function pool(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,capacity:number){
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);mesh.name=name;mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);return {mesh,capacity,used:0};
 }
 const boxes=pool('harbor-containers-and-cranes',cube,standard,1100);
 const lamps=pool('habitat-neon-trim',cube,glow,360);
 const trunks=pool('forest-trunks',new THREE.CylinderGeometry(.12,.2,1,5),new THREE.MeshStandardMaterial({color:'#253746'}),160);
 const crownGeometry=new THREE.ConeGeometry(1,1,5);
 const crowns=pool('forest-canopies',crownGeometry,new THREE.MeshStandardMaterial({color:'#103c38',roughness:.9}),300);
 const forestWire=pool('forest-neon-edges',crownGeometry,new THREE.MeshBasicMaterial({color:'#5ee7a7',wireframe:true,transparent:true,opacity:.62}),300);
 const rockGeometry=new THREE.DodecahedronGeometry(1,0);
 const rocks=pool('mountain-and-desert-rocks',rockGeometry,standard,130);
 const rockWire=pool('rock-neon-edges',rockGeometry,new THREE.MeshBasicMaterial({color:'#ffffff',wireframe:true,transparent:true,opacity:.55}),130);
 const pools=[boxes,lamps,trunks,crowns,forestWire,rocks,rockWire];
 type Pool=typeof boxes;
 function instance(pool:Pool,pos:number[],scale:number[],tint:string,yaw=0){
  if(pool.used>=pool.capacity)return;
  dummy.position.fromArray(pos);dummy.scale.fromArray(scale);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();
  pool.mesh.setMatrixAt(pool.used,dummy.matrix);color.set(tint);pool.mesh.setColorAt(pool.used,color);pool.used++;
 }
 function beam(pool:Pool,a:number[],b:number[],width:number,tint:string){
  if(pool.used>=pool.capacity)return;
  const start=new THREE.Vector3().fromArray(a),delta=new THREE.Vector3().fromArray(b).sub(start);
  dummy.position.copy(start).addScaledVector(delta,.5);dummy.scale.set(width,delta.length(),width);
  dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());dummy.updateMatrix();
  pool.mesh.setMatrixAt(pool.used,dummy.matrix);color.set(tint);pool.mesh.setColorAt(pool.used,color);pool.used++;
 }
 const tunnelGeometry=new THREE.BufferGeometry(),tunnelPositions=new Float32Array(116*5*18);
 tunnelGeometry.setAttribute('position',new THREE.BufferAttribute(tunnelPositions,3).setUsage(THREE.DynamicDrawUsage));
 const shell=new THREE.Mesh(tunnelGeometry,new THREE.MeshStandardMaterial({color:'#152137',emissive:'#0d192c',emissiveIntensity:.45,metalness:.35,roughness:.65,side:THREE.DoubleSide}));
 shell.name='tunnel-shell';shell.frustumCulled=false;group.add(shell);
 const seaGeometry=new THREE.BufferGeometry(),seaPositions=new Float32Array(80*18),seaMask=new Float32Array(80*6);
 seaGeometry.setAttribute('position',new THREE.BufferAttribute(seaPositions,3).setUsage(THREE.DynamicDrawUsage));
 seaGeometry.setAttribute('waterMask',new THREE.BufferAttribute(seaMask,1).setUsage(THREE.DynamicDrawUsage));
 const seaMaterial=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true,
  uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),time:{value:0},origin:{value:0}},
  vertexShader:`attribute float waterMask;varying float vMask;varying vec2 vWorld;uniform float origin;
   #include <fog_pars_vertex>
   void main(){vMask=waterMask;vWorld=vec2(position.x,position.z+origin);vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
   }`,
  fragmentShader:`varying float vMask;varying vec2 vWorld;uniform float time;
   #include <fog_pars_fragment>
   void main(){if(vMask<.015)discard;float wave=pow(.5+.5*sin(vWorld.y*.15+sin(vWorld.x*.07)+time*.65),15.);
    float grid=pow(.5+.5*sin(vWorld.x*.09+vWorld.y*.012),28.);
    gl_FragColor=vec4(vec3(.008,.16,.25)+vec3(.04,.42,.48)*(wave*.8+grid*.35),vMask*.93);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
 });
 const sea=new THREE.Mesh(seaGeometry,seaMaterial);sea.name='coastal-sea';sea.frustumCulled=false;group.add(sea);
 let previousBase=NaN,previousSeed=NaN;
 function update(distance:number,seed=8417,elapsed=0){
  const base=Math.floor(distance/20)*20;group.position.z=base-distance;
  seaMaterial.uniforms.time.value=elapsed;seaMaterial.uniforms.origin.value=base;
  if(base===previousBase&&seed===previousSeed)return;
  previousBase=base;previousSeed=seed;for(const pool of pools)pool.used=0;
  // Large, gently animated water surface, only on the seaward side of coast/harbor.
  let water=0,maskIndex=0;
  for(let row=0;row<80;row++){
   const s=base-240+row*20;
   for(const [q,d] of [[18,0],[18,20],[950,0],[950,0],[18,20],[950,20]]){
    const at=s+d,p=roadAt(at,seed),blend=biomeBlend(at,seed);
    const strength=blend.reduce((sum,b)=>sum+(b.biome==='coast'?1:b.biome==='harbor'?.8:0)*b.weight,0);
    // Harbor water starts beyond the quays; the coastal sea begins just past the shoulder.
    const coast=biomeAt(at,seed)==='harbor'?q+65:q;
    seaPositions.set([-p.x-coast,p.y-3.2,at-base],water);water+=3;seaMask[maskIndex++]=strength;
   }
  }
  seaGeometry.attributes.position.needsUpdate=true;seaGeometry.attributes.waterMask.needsUpdate=true;
  // Forest, rock formations, dunes, port cranes and shipping-container stacks.
  const propBase=Math.floor(distance/40)*40-240;
  for(let row=0;row<38;row++){
   const s=propBase+row*40,p=roadAt(s,seed),biome=biomeAt(s,seed),lot=Math.floor(s/40)+seed;
   const z=s-base,worldRow=Math.floor(s/40);
   if(biome==='forest'){
    for(const side of [-1,1])for(let col=0;col<2;col++){
     const q=18+col*20+hash(lot+col*31+side)*12,h=11+hash(lot+col*17)*16,x=-p.x+side*q,ground=p.y+terrainHeight(s,q,side,seed);
     instance(trunks,[x,ground+h*.35,z],[2,h*.7,2],'#263b43');
     for(let layer=0;layer<2;layer++){
      const pos=[x,ground+h*(.55+layer*.25),z],scale=[5-layer,h*.65,5-layer];
      instance(crowns,pos,scale,'#103c38');instance(forestWire,pos,scale,'#67e7b0');
     }
    }
   }
   if(biome==='mountains'||biome==='desert'||biome==='tunnel'||biome==='coast'){
    for(const side of [-1,1]){
     if(biome==='coast'&&side<0)continue;
     const q=biome==='mountains'?42+hash(lot+side)*50:biome==='desert'?75+hash(lot+side)*90:45+hash(lot+side)*60;
     const h=biome==='mountains'?25+hash(lot+18)*45:biome==='tunnel'?32+hash(lot+18)*30:biome==='desert'?8+hash(lot+18)*14:18+hash(lot+18)*25;
     const pos=[-p.x+side*q,p.y+terrainHeight(s,q,side,seed)+h*.55,z],scale=[biome==='desert'?26:biome==='mountains'?23:13,h*.7,biome==='desert'?25:17];
     const tint=biome==='desert'?'#995832':biome==='coast'?'#586a83':'#5a718b';
     instance(rocks,pos,scale,tint);instance(rockWire,pos,scale,biome==='desert'?'#ffc36c':'#99d7f4');
    }
   }
   if(biome==='harbor'){
    for(const side of [-1,1])for(let col=0;col<3;col++)for(let stack=0;stack<2;stack++){
     const q=24+col*8,pos=[-p.x+side*q,p.y+.5+stack*3.1,z];
     instance(boxes,pos,[6.5,3,17],(worldRow+col)%2?'#1f8caa':'#c56733');
     instance(lamps,[pos[0],pos[1]+1.45,z-8.55],[6.5,.06,.08],'#7fe3eb');
     if(col===0)for(let rib=0;rib<5;rib++)instance(boxes,[pos[0]-2.6+rib*1.3,pos[1],z-8.53],[.07,2.8,.08],'#405665');
    }
    if(worldRow%3===0){
     for(const q of [56,100]){
      instance(boxes,[-p.x-q,p.y+18,z],[1.5,36,2],'#687a87');
      instance(boxes,[-p.x-q,p.y-2,z],[6,5,8],'#344b5d');
     }
     instance(boxes,[-p.x-78,p.y+36,z],[65,2,2],'#a16b39');
     instance(lamps,[-p.x-78,p.y+37.1,z],[65,.12,.13],'#ffd286');
     instance(boxes,[-p.x-96,p.y+25,z],[.3,20,.3],'#739fae');
    }
   }
   if(biome==='coast'&&worldRow%7===0){
    instance(boxes,[-p.x-37,p.y+9,z],[4,26,4],'#bcc8d4');
    for(const height of [4,10,16])instance(boxes,[-p.x-37,p.y+height,z],[4.08,1.4,4.08],'#e3667a');
    instance(boxes,[-p.x-37,p.y+22,z],[7,3,7],'#1b3b52');
    instance(boxes,[-p.x-37,p.y+24,z],[8,.6,8],'#24364d');
    instance(lamps,[-p.x-37,p.y+23,z],[7,.6,7],'#9bfcf4');
   }
  }
  // A real enclosing shell follows road height and curvature. Ribs reveal entry/exit.
  let cursor=0;const tunnelBase=Math.floor((distance-240)/12)*12;
  function tunnelVertex(s:number,x:number,y:number){const p=roadAt(s,seed);tunnelPositions.set([-p.x+x,p.y+y,s-base],cursor);cursor+=3;}
  for(let row=0;row<116;row++){
   const s=tunnelBase+row*12;if(!insideTunnel(s+6,seed))continue;
   for(let j=0;j<5;j++){
    const [x,y]=profile[j],[u,v]=profile[j+1];
    tunnelVertex(s,x,y);tunnelVertex(s+12,x,y);tunnelVertex(s,u,v);
    tunnelVertex(s,u,v);tunnelVertex(s+12,x,y);tunnelVertex(s+12,u,v);
   }
   if(Math.floor(s/12)%2===0){
    const p=roadAt(s,seed);
    for(let j=0;j<5;j++)beam(lamps,[-p.x+profile[j][0],p.y+profile[j][1]+.03,s-base],[-p.x+profile[j+1][0],p.y+profile[j+1][1]+.03,s-base],.14,j===2?'#ffbf6a':'#64e8f2');
    instance(lamps,[-p.x,p.y+9.8,s-base],[4,.12,3],'#a8efff');
   }
  }
  tunnelGeometry.setDrawRange(0,cursor/3);tunnelGeometry.attributes.position.needsUpdate=true;tunnelGeometry.computeVertexNormals();
  for(const pool of pools){pool.mesh.count=pool.used;pool.mesh.instanceMatrix.needsUpdate=true;if(pool.mesh.instanceColor)pool.mesh.instanceColor.needsUpdate=true;}
  group.userData.biome=biomeAt(distance,seed);
 }
 return {group,update};
}
