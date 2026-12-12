import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original biomechanical silhouettes, designed to be read from underneath.
export const INVADER_DESIGNS=[
 {id:'overseer',armor:'#9274bc',energy:'#cb77ff',eyes:'#ffb26d',limbs:3},
 {id:'manta',armor:'#5797b6',energy:'#61e3ed',eyes:'#ffc477',limbs:2},
 {id:'crab',armor:'#bd7589',energy:'#ff7baf',eyes:'#ffe09c',limbs:3},
 {id:'scarab',armor:'#74a8a0',energy:'#65edc4',eyes:'#ffba64',limbs:3},
 {id:'harvester',armor:'#b69b6b',energy:'#ffd888',eyes:'#fff0c1',limbs:4},
] as const;
type Batch='hull'|'armor'|'energy'|'eyes';
const batchNames:Record<Batch,string>={hull:'alien-chassis',armor:'carapace-armour',energy:'energy-channels',eyes:'invader-sensors'};

/** Five cached designs, four opaque material batches per ship, shared by map and cockpit. */
export function createInvaderModels(){
 const chassis=new T.MeshStandardMaterial({color:'#162331',roughness:.5,metalness:.45});
 const materials=INVADER_DESIGNS.map(d=>({hull:chassis,
  armor:new T.MeshStandardMaterial({color:d.armor,roughness:.4,metalness:.48,emissive:d.armor,emissiveIntensity:.065}),
  energy:new T.MeshBasicMaterial({color:d.energy,toneMapped:false}),eyes:new T.MeshBasicMaterial({color:d.eyes,toneMapped:false})}));
 const geometries=INVADER_DESIGNS.map((design,index)=>{
  const parts:Record<Batch,T.BufferGeometry[]>={hull:[],armor:[],energy:[],eyes:[]},pose=new T.Object3D();
  function piece(batch:Batch,g:T.BufferGeometry,p:[number,number,number],scale:[number,number,number]=[1,1,1],r:[number,number,number]=[0,0,0]){
   const geometry=g.index?g.toNonIndexed():g;if(geometry!==g)g.dispose();pose.position.set(...p);pose.scale.set(...scale);pose.rotation.set(...r);pose.updateMatrix();geometry.applyMatrix4(pose.matrix);parts[batch].push(geometry);
  }
  function plate(batch:Batch,points:number[][],y:number,depth=.07){
   const shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
   const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.018,bevelSize:.025,bevelSegments:1,steps:1});g.rotateX(Math.PI/2);piece(batch,g,[0,y,0]);
  }
  const mirror=(points:number[][],side:number)=>points.map(([x,z])=>[x*side,z]);
  function vein(points:number[][],y:number,width=.025){
   for(let i=1;i<points.length;i++){const [x0,z0]=points[i-1],[x1,z1]=points[i],angle=Math.atan2(z1-z0,x1-x0);piece('energy',new T.BoxGeometry(Math.hypot(x1-x0,z1-z0),.014,width),[(x0+x1)/2,y,(z0+z1)/2],[1,1,1],[0,-angle,0]);}
  }
  // The convex, solid belly keeps upper ships naturally hidden in the depth stack.
  plate('hull',[[0,-1.34],[.67,-1.2],[1.16,-.67],[1.34,.12],[.99,1.05],[.45,1.43],[-.45,1.43],[-.99,1.05],[-1.34,.12],[-1.16,-.67],[-.67,-1.2]],-.6,.42);
  piece('hull',new T.IcosahedronGeometry(1,1),[0,.13,-.08],[.84,.93,1.13]);
  piece('armor',new T.IcosahedronGeometry(1,1),[0,.68,-.15],[.55,.47,.86]);
  for(const side of [-1,1]){
   // Interlocking cheek plates, a bifurcated brow and serrated cheek vents.
   plate('armor',mirror([[.08,-1.16],[.58,-1.13],[1.06,-.62],[1.18,.06],[.94,.75],[.56,1.04],[.27,.64],[.41,.03],[.16,-.27]],side),-1.025,.075);
   plate('armor',mirror([[.06,-1.19],[.62,-1.11],[.84,-.81],[.22,-.65]],side),-1.11,.07);
   for(let i=0;i<4;i++)piece('hull',new T.BoxGeometry(.21,.024,.047),[side*.96,-1.136,-.02+i*.14],[1,1,1],[0,side*-.22,0]);
   vein(mirror([[.29,-1.04],[.63,-.95],[.94,-.59]],side),-1.16,.025);
   vein(mirror([[1.09,.12],[.93,.57],[.65,.88]],side),-1.125,.023);
   for(const z of [-.77,.16,.68])piece('hull',new T.CylinderGeometry(.035,.035,.02,6),[side*(z<0?.91:1.04),-1.14,z]);
   // Recessed, slanted sensor sockets are visible on the belly, not on a hidden canopy.
   const eye=index===2?[[.18,-.54],[.73,-.6],[.63,-.22],[.25,-.28]]:[[.18,-.54],[.77,-.66],[.61,-.23],[.25,-.29]];
   plate('hull',mirror(eye.map(([x,z])=>[x*1.12,z]),side),-1.15,.06);
   plate('eyes',mirror(eye.map(([x,z])=>[x*.9,z*.87-.055]),side),-1.225,.018);
   // Split pincers and layered mechanical limbs, all inside the original visual envelope.
   plate('hull',mirror([[.43,.57],[.78,.65],[.74,1.24],[.39,1.48],[.22,1.2],[.44,1.17]],side),-.86,.17);
   plate('armor',mirror([[.55,.7],[.7,.76],[.62,1.2],[.39,1.36],[.36,1.18],[.5,1.1]],side),-1.055,.065);
   plate('eyes',mirror([[.47,1.16],[.56,1.16],[.38,1.34]],side),-1.145,.01);
   for(let limb=0;limb<design.limbs;limb++){
    const z=-.87+limb*(1.68/Math.max(1,design.limbs-1));
    const swept=index===1?-.22:index===0?.12:.03;
    plate('hull',mirror([[.98,z-.16],[1.35,z-.13+swept],[1.44,z+.12+swept],[1.2,z+.32],[1.02,z+.17]],side),-.55,.22);
    plate('armor',mirror([[1.1,z-.13],[1.33,z-.09+swept],[1.38,z+.09+swept],[1.22,z+.23]],side),-.805,.075);
    piece('hull',new T.CylinderGeometry(.11,.13,.14,8),[side*1.09,-.72,z+.02]);
    vein(mirror([[1.14,z-.05],[1.3,z+.02+swept]],side),-.914,.024);
   }
  }
  // A central keel stays opaque; an inset hex reactor below it powers the weapon.
  plate('armor',[[0,-.8],[.2,-.54],[.14,.28],[0,.4],[-.14,.28],[-.2,-.54]],-1.12,.08);
  for(const z of [-.31,-.08,.14])piece('hull',new T.BoxGeometry(.19,.019,.028),[0,-1.226,z]);
  piece('hull',new T.CylinderGeometry(.3,.34,.1,6),[0,-1.05,.64]);
  piece('energy',new T.TorusGeometry(.23,.035,6,6),[0,-1.14,.64],[1,1,1],[Math.PI/2,0,0]);
  piece('energy',new T.OctahedronGeometry(.15),[0,-1.18,.64],[1,.35,1]);
  piece('eyes',new T.SphereGeometry(.06,8,6),[0,-1.23,-.83],[1,.35,1]);
  // Different castes have distinct crowns/shoulders without larger collision boxes.
  if(index===0){
   for(const side of [-1,1])plate('armor',mirror([[.13,-1.03],[.34,-1.46],[.49,-1.38],[.52,-.96]],side),-.46,.18);
   for(let i=0;i<3;i++)piece('energy',new T.OctahedronGeometry(.075),[(i-1)*.19,-1.19,-.98],[1,.3,1]);
  }else if(index===1){
   for(const side of [-1,1])plate('armor',mirror([[.65,-.95],[1.42,-.57],[1.24,.3],[.99,-.2]],side),-.88,.12);
  }else if(index===2){
   for(const side of [-1,1])plate('armor',mirror([[.71,-.86],[1.17,-1.15],[1.34,-.78],[1.09,-.51]],side),-.94,.13);
  }else if(index===3){
   for(let i=0;i<3;i++)plate('armor',[[-.3,-1.16+i*.18],[0,-1.31+i*.18],[.3,-1.16+i*.18],[0,-1+i*.18]],-.92-i*.065,.075);
  }else{
   // The bonus harvester reads as a ribbed alien carrier, rather than a sixth fighter.
   piece('armor',new T.TorusGeometry(.82,.115,6,16),[0,-.73,.02],[1.48,1,1],[Math.PI/2,0,0]);
   for(const side of [-1,1])for(let i=0;i<3;i++)piece('eyes',new T.SphereGeometry(.065,8,6),[side*(.42+i*.24),-1.21,.38],[1,.35,1]);
  }
  const result={} as Record<Batch,T.BufferGeometry>;
  for(const batch of Object.keys(parts) as Batch[]){const g=mergeGeometries(parts[batch]);if(!g)throw new Error('Invader geometry merge failed');g.rotateZ(Math.PI);result[batch]=g;for(const p of parts[batch])p.dispose();}
  return result;
 });
 function create(parent:T.Object3D,initial=3){
  const group=new T.Group();group.name='volumetric-invader';parent.add(group);
  const meshes={} as Record<Batch,T.Mesh>;
  for(const batch of Object.keys(batchNames) as Batch[]){const mesh=new T.Mesh(geometries[initial][batch],materials[initial][batch]);mesh.name=batchNames[batch];group.add(mesh);meshes[batch]=mesh;}
  let current=-1;
  function setVariant(index:number){if(index===current)return;current=index;const d=INVADER_DESIGNS[index];if(!d)throw new Error('Unknown invader design');for(const batch of Object.keys(meshes) as Batch[]){meshes[batch].geometry=geometries[index][batch];meshes[batch].material=materials[index][batch];}group.userData.kind=d.id;group.userData.underside=true;}
  setVariant(initial);return {group,setVariant};
 }
 function animate(time:number,reduced=false){
  for(let i=0;i<materials.length;i++){materials[i].energy.color.set(INVADER_DESIGNS[i].energy).multiplyScalar(reduced?.86:.8+.09*Math.sin(time*1.5+i));materials[i].eyes.color.set(INVADER_DESIGNS[i].eyes).multiplyScalar(reduced?.94:.92+.06*Math.sin(time*1.1+i));}
 }
 const resources={geometries:[...new Set(geometries.flatMap(g=>Object.values(g)))],materials:[...new Set<T.Material>(materials.flatMap(m=>Object.values(m)))]};
 return {create,animate,resources};
}
