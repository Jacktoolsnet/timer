import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Original biomechanical silhouettes, designed to be read from underneath.
export const INVADER_DESIGNS=[
 {id:'overseer',armor:'#9274bc',energy:'#cb77ff',eyes:'#ffb26d',limbs:3},
 {id:'manta',armor:'#5797b6',energy:'#61e3ed',eyes:'#ffc477',limbs:2},
 {id:'crab',armor:'#b69354',energy:'#ffd36b',eyes:'#fff0b0',limbs:3},
 {id:'scarab',armor:'#74a8a0',energy:'#65edc4',eyes:'#ffba64',limbs:3},
 {id:'harvester',armor:'#b69b6b',energy:'#ffd888',eyes:'#fff0c1',limbs:4},
 {id:'command',armor:'#b66b83',energy:'#ff537e',eyes:'#91fff0',limbs:0},
] as const;
type Batch='hull'|'armor'|'energy'|'eyes';
const batchNames:Record<Batch,string>={hull:'alien-chassis',armor:'carapace-armour',energy:'energy-channels',eyes:'invader-sensors'};

/** Six cached designs, four opaque material batches per ship, shared by map and cockpit. */
export function createInvaderModels(){
 const chassis=new T.MeshStandardMaterial({color:'#162331',roughness:.5,metalness:.45});
 const materials=INVADER_DESIGNS.map(d=>({hull:chassis,
  armor:new T.MeshStandardMaterial({color:d.armor,roughness:.4,metalness:.48,emissive:d.armor,emissiveIntensity:.065}),
  energy:new T.MeshBasicMaterial({color:d.energy,toneMapped:false}),eyes:new T.MeshBasicMaterial({color:d.eyes,toneMapped:false})}));
 const chargingEnergy=Array.from({length:5},(_,i)=>new T.MeshBasicMaterial({color:new T.Color('#fff0b5').multiplyScalar(1+i*.2),toneMapped:false}));
 const crackedArmour=new T.MeshStandardMaterial({color:'#655f79',roughness:.7,metalness:.3,emissive:'#30213f',emissiveIntensity:.1});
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
  if(index===5){
   // Broad carrier with a forked prow, a central armoured spine and two
   // exposed cyan reactor wells. Geometry, not a colour-only role badge.
   plate('hull',[[-1.52,-1.34],[-.65,-1.68],[0,-1.35],[.65,-1.68],[1.52,-1.34],[1.52,1.08],[.95,1.73],[.45,1.18],[-.45,1.18],[-.95,1.73],[-1.52,1.08]],-.55,.66);
   piece('armor',new T.IcosahedronGeometry(1,1),[0,.25,0],[1.1,1.05,1.5]);
   plate('armor',[[-.28,-1.7],[.28,-1.7],[.38,1.1],[0,1.72],[-.38,1.1]],-1.18,.2);
   for(const side of [-1,1]){
    plate('armor',mirror([[.48,-1.52],[1.41,-1.2],[1.41,1.02],[.97,1.5],[.55,1.03]],side),-1.06,.16);
    vein(mirror([[.65,-1.36],[1.25,-1.05],[1.25,1.02],[.99,1.29]],side),-1.25,.06);
    piece('hull',new T.CylinderGeometry(.56,.59,.22,12),[side*.82,-1.27,0]);
    piece('energy',new T.TorusGeometry(.48,.055,6,16),[side*.82,-1.43,0],[1,1,1],[Math.PI/2,0,0]);
    piece('eyes',new T.CylinderGeometry(.42,.42,.045,12),[side*.82,-1.46,0]);
    for(let i=0;i<3;i++)piece('energy',new T.BoxGeometry(.2,.03,.045),[side*1.03,-1.25,.7+i*.16]);
    piece('hull',new T.CylinderGeometry(.16,.19,.3,10),[side*1.055,-1.38,.68]);
   }
  }else if(index===0){
   // The armoured caste is a solid, tapered tower shield, not an insect with a badge.
   // Its broad continuous guards deliberately replace the scouts' pincers and legs.
   const shield=[[-.67,-1.37],[.67,-1.37],[1.09,-.87],[1.09,.55],[.66,1.08],[0,1.49],[-.66,1.08],[-1.09,.55],[-1.09,-.87]];
   plate('hull',shield,-.58,.44);
   piece('hull',new T.IcosahedronGeometry(1,1),[0,.13,-.08],[.79,.96,1.12]);
   piece('armor',new T.IcosahedronGeometry(1,1),[0,.71,-.1],[.58,.5,.89]);
   plate('armor',shield.map(([x,z])=>[x*.94,z*.96]),-.99,.16);
   for(const side of [-1,1]){
    // Thick overlapping shoulder / side guards make a recognisable armoured outline.
    plate('armor',mirror([[.67,-1.23],[1.2,-.91],[1.2,.53],[.89,.94],[.76,.49],[.8,-.71]],side),-1.08,.14);
    vein(mirror([[.87,-1.02],[1.08,-.78],[1.08,.43],[.83,.77]],side),-1.245,.04);
    for(let i=0;i<3;i++)piece('hull',new T.BoxGeometry(.24,.025,.055),[side*.96,-1.26,-.48+i*.22]);
    // Eyes remain exposed above the large shield face.
    plate('hull',mirror([[.15,-.67],[.76,-.67],[.65,-.2],[.19,-.2]],side),-1.15,.06);
    plate('eyes',mirror([[.2,-.55],[.71,-.57],[.6,-.26],[.25,-.28]],side),-1.235,.02);
    for(const z of [-1.12,.65])piece('hull',new T.CylinderGeometry(.065,.065,.035,8),[side*.65,-1.26,z]);
   }
   // Most of the visible belly is an unmistakable layered, pointed shield.
   plate('hull',[[-.79,-.08],[.79,-.08],[.69,.67],[0,1.31],[-.69,.67]],-1.19,.12);
   plate('armor',[[-.7,-.02],[.7,-.02],[.59,.61],[0,1.19],[-.59,.61]],-1.34,.1);
   vein([[-.62,.06],[.62,.06],[.52,.57],[0,1.08],[-.52,.57],[-.62,.06]],-1.465,.045);
   plate('energy',[[0,.17],[.17,.35],[0,.8],[-.17,.35]],-1.475,.018);
   for(const z of [-1.07,-.89])piece('energy',new T.BoxGeometry(.48,.025,.04),[0,-1.2,z]);
  }else if(index===2){
   // Heavy gunner: narrow head between two broad, rectangular weapon pods.
   // Long rails and large downward-facing muzzles are readable even without colour.
   plate('hull',[[-.51,-1.33],[.51,-1.33],[.73,-.7],[.61,.91],[0,1.12],[-.61,.91],[-.73,-.7]],-.6,.42);
   piece('hull',new T.IcosahedronGeometry(1,1),[0,.13,-.08],[.62,.94,1.05]);
   piece('armor',new T.IcosahedronGeometry(1,1),[0,.7,-.15],[.5,.49,.8]);
   plate('armor',[[-.43,-1.25],[.43,-1.25],[.61,-.77],[.5,.1],[0,.42],[-.5,.1],[-.61,-.77]],-1.025,.12);
   for(const side of [-1,1]){
    plate('hull',mirror([[.64,-.97],[1.18,-.97],[1.45,-.66],[1.45,1.08],[1.2,1.43],[.8,1.43],[.65,1.12]],side),-.65,.4);
    plate('armor',mirror([[.74,-.88],[1.13,-.88],[1.35,-.61],[1.35,.96],[1.17,1.28],[.86,1.28],[.74,1.04]],side),-1.08,.14);
    // Shoulder armour and exposed barrel rails visually separate the two cannons.
    plate('armor',mirror([[.7,-.92],[1.15,-.92],[1.39,-.6],[1.39,-.19],[.71,-.19]],side),-1.245,.09);
    for(const x of [.8,1.31])piece('hull',new T.BoxGeometry(.075,.19,1.24),[side*x,-1.31,.53]);
    for(let i=0;i<3;i++)piece('hull',new T.BoxGeometry(.34,.026,.065),[side*1.04,-1.36,-.67+i*.13]);
    vein(mirror([[.8,-.84],[1.1,-.84],[1.26,-.61]],side),-1.365,.04);
    vein(mirror([[.78,.01],[.78,1.04],[.92,1.21]],side),-1.44,.035);
    piece('hull',new T.CylinderGeometry(.31,.36,.25,12),[side*1.055,-1.34,.68]);
    piece('armor',new T.TorusGeometry(.28,.075,6,12),[side*1.055,-1.49,.68],[1,1,1],[Math.PI/2,0,0]);
    piece('hull',new T.CylinderGeometry(.22,.22,.025,12),[side*1.055,-1.51,.68]);
    piece('energy',new T.TorusGeometry(.19,.045,6,12),[side*1.055,-1.535,.68],[1,1,1],[Math.PI/2,0,0]);
    piece('eyes',new T.CylinderGeometry(.105,.105,.025,12),[side*1.055,-1.555,.68]);
    plate('hull',mirror([[.15,-.66],[.67,-.66],[.61,-.2],[.19,-.2]],side),-1.15,.06);
    plate('eyes',mirror([[.2,-.55],[.64,-.57],[.58,-.26],[.25,-.28]],side),-1.235,.02);
   }
   plate('hull',[[-.16,-1.18],[.16,-1.18],[.13,.77],[0,1],[-.13,.77]],-1.16,.09);
   vein([[0,-1.07],[0,-.75]],-1.28,.055);
   piece('energy',new T.OctahedronGeometry(.17),[0,-1.29,.35],[1,.35,1]);
  }else{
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
  if(index===1){
   for(const side of [-1,1])plate('armor',mirror([[.65,-.95],[1.42,-.57],[1.24,.3],[.99,-.2]],side),-.88,.12);
  }else if(index===3){
   for(let i=0;i<3;i++)plate('armor',[[-.3,-1.16+i*.18],[0,-1.31+i*.18],[.3,-1.16+i*.18],[0,-1+i*.18]],-.92-i*.065,.075);
  }else{
   // The bonus harvester remains a ribbed alien carrier.
   piece('armor',new T.TorusGeometry(.82,.115,6,16),[0,-.73,.02],[1.48,1,1],[Math.PI/2,0,0]);
   for(const side of [-1,1])for(let i=0;i<3;i++)piece('eyes',new T.SphereGeometry(.065,8,6),[side*(.42+i*.24),-1.21,.38],[1,.35,1]);
  }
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
  function setBattleState(hp:number,charge=0){
   meshes.armor.material=current===0&&hp===1?crackedArmour:materials[current].armor;
   meshes.energy.material=(current===2||current===5)&&charge>0?chargingEnergy[Math.min(4,Math.floor(charge*5))]:materials[current].energy;
   group.userData.charging=(current===2||current===5)&&charge>0;
   group.userData.armourBroken=current===0&&hp===1;
   group.userData.coreHp=current===5?hp:0;
  }
  setVariant(initial);return {group,setVariant,setBattleState};
 }
 function animate(time:number,reduced=false){
  for(let i=0;i<materials.length;i++){materials[i].energy.color.set(INVADER_DESIGNS[i].energy).multiplyScalar(reduced?.86:.8+.09*Math.sin(time*1.5+i));materials[i].eyes.color.set(INVADER_DESIGNS[i].eyes).multiplyScalar(reduced?.94:.92+.06*Math.sin(time*1.1+i));}
 }
 const resources={geometries:[...new Set(geometries.flatMap(g=>Object.values(g)))],materials:[...new Set<T.Material>([...materials.flatMap(m=>Object.values(m)),...chargingEnergy,crackedArmour])]};
 return {create,animate,resources};
}
