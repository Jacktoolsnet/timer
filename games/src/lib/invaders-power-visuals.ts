import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {POWER_COLORS,POWER_KINDS,type PowerPickup} from './invaders-powerups.ts';
import type {ClassicRun} from './classic-invaders-engine.ts';
type Batch='housing'|'metal'|'colour'|'energy';
/** Solid open-cage capsules with raised symbols, cached in four batches per kind.
 * No glass, billboards or overlapping transparent shells: real depth in both views. */
export function createPowerVisuals(parent:T.Object3D){
 const root=new T.Group();root.name='power-up-supplies';parent.add(root);
 const housing=new T.MeshStandardMaterial({color:'#14263a',metalness:.55,roughness:.4});
 const metal=new T.MeshStandardMaterial({color:'#a3bac9',metalness:.7,roughness:.32});
 const badges=POWER_KINDS.map(kind=>{
  const group=new T.Group();group.name='supply-'+kind;group.userData.kind=kind;group.userData.visual='volumetric-capsule';root.add(group);
  const colour=new T.MeshStandardMaterial({color:POWER_COLORS[kind],emissive:POWER_COLORS[kind],emissiveIntensity:.55,metalness:.24,roughness:.35});
  const energy=new T.MeshBasicMaterial({color:POWER_COLORS[kind],toneMapped:false});
  const materials={housing,metal,colour,energy},parts:Record<Batch,T.BufferGeometry[]>={housing:[],metal:[],colour:[],energy:[]},pose=new T.Object3D();
  function piece(batch:Batch,g:T.BufferGeometry,x=0,y=0,z=0,rotation:[number,number,number]=[0,0,0]){
   const geometry=g.index?g.toNonIndexed():g;if(geometry!==g)g.dispose();
   pose.position.set(x,y,z);pose.rotation.set(...rotation);pose.updateMatrix();geometry.applyMatrix4(pose.matrix);parts[batch].push(geometry);
  }
  function relief(batch:Batch,points:number[][],y:number,depth:number){
   const shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
   const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,steps:1});
   g.rotateX(Math.PI/2);piece(batch,g,0,y,0);
  }
  // Thick rear cap, a glowing reactor and two separated structural hoops create
  // a readable near/far volume instead of a thin sign facing the camera.
  piece('housing',new T.CylinderGeometry(.66,.5,.3,8),0,-.43,0);
  piece('metal',new T.TorusGeometry(.65,.065,6,24),0,-.55,0,[Math.PI/2,0,0]);
  piece('energy',new T.IcosahedronGeometry(.36,1),0,-.05,0);
  piece('housing',new T.TorusGeometry(.72,.1,6,24),0,.38,0,[Math.PI/2,0,0]);
  piece('energy',new T.TorusGeometry(.73,.028,5,32),0,.455,0,[Math.PI/2,0,0]);
  // Curved cage ribs and raised corner clamps expose the capsule's side walls.
  for(let i=0;i<4;i++){
   const angle=Math.PI/4+i*Math.PI/2,x=Math.cos(angle),z=Math.sin(angle);
   piece('metal',new T.TorusGeometry(.7,.055,5,12,Math.PI),0,-.02,0,[0,-angle,Math.PI/2]);
   piece('housing',new T.BoxGeometry(.2,.25,.23),x*.59,.4,z*.59,[0,-angle,0]);
   piece('energy',new T.BoxGeometry(.105,.045,.15),x*.59,.55,z*.59,[0,-angle,0]);
  }
  // An opaque front socket separates the relief from the luminous core behind it.
  piece('housing',new T.CylinderGeometry(.52,.48,.12,8),0,.52,0);
  if(kind==='double'){
   // Two actual energy cells sit behind two solid, bevelled arrowheads.
   for(const x of [-.3,.3]){
    piece('metal',new T.CylinderGeometry(.14,.14,.67,8),x,.02,0,[Math.PI/2,0,0]);
    piece('energy',new T.TorusGeometry(.145,.035,5,12),x,.02,-.24);
    relief('colour',[[x-.08,.37],[x+.08,.37],[x+.08,-.13],[x+.21,-.13],[x,-.43],[x-.21,-.13],[x-.08,-.13]],.82,.21);
   }
  }else if(kind==='shield'){
   relief('metal',[[0,-.5],[.45,-.3],[.38,.22],[0,.54],[-.38,.22],[-.45,-.3]],.79,.2);
   relief('colour',[[0,-.42],[.35,-.25],[.29,.17],[0,.43],[-.29,.17],[-.35,-.25]],.87,.1);
   relief('energy',[[0,-.26],[.045,-.2],[.045,.17],[0,.25],[-.045,.17],[-.045,-.2]],.905,.025);
  }else if(kind==='repair'){
   relief('metal',[[-.18,-.46],[.18,-.46],[.18,-.18],[.46,-.18],[.46,.18],[.18,.18],[.18,.46],[-.18,.46],[-.18,.18],[-.46,.18],[-.46,-.18],[-.18,-.18]],.79,.2);
   relief('colour',[[-.12,-.4],[.12,-.4],[.12,-.12],[.4,-.12],[.4,.12],[.12,.12],[.12,.4],[-.12,.4],[-.12,.12],[-.4,.12],[-.4,-.12],[-.12,-.12]],.88,.12);
  }
  if(kind==='rapid'){
   relief('colour',[[.08,-.5],[-.37,.1],[-.04,.1],[-.12,.51],[.4,-.14],[.07,-.14]],.87,.22);
  }else if(kind==='laser'){
   piece('colour',new T.BoxGeometry(.14,.25,1.05),0,.8,0);
   for(const z of [-.4,.4])piece('metal',new T.TorusGeometry(.23,.06,6,16),0,.78,z);
   for(const x of [-.35,.35])piece('energy',new T.BoxGeometry(.08,.15,.45),x,.8,0);
  }else if(kind==='split'){
   relief('colour',[[-.07,.5],[.07,.5],[.07,.02],[.45,-.3],[.45,-.5],[.24,-.5],[0,-.16],[-.24,-.5],[-.45,-.5],[-.45,-.3],[-.07,.02]],.87,.22);
  }
  for(const batch of Object.keys(parts) as Batch[]){
   const geometry=mergeGeometries(parts[batch]);if(!geometry)throw new Error('Supply capsule geometry merge failed');
   const mesh=new T.Mesh(geometry,materials[batch]);mesh.name='supply-'+batch;group.add(mesh);for(const g of parts[batch])g.dispose();
  }
  return group;
 });
 function draw(s:ClassicRun,position:(pickup:PowerPickup,target:T.Vector3)=>void,scale=1,reduced=false){
  for(const badge of badges){const pickup=s.pickups.find(p=>p.kind===badge.userData.kind);badge.visible=!!pickup;if(!pickup)continue;
   position(pickup,badge.position);badge.scale.setScalar(scale);
   // Keep the symbol upright and readable. A shallow tilt exposes real thickness;
   // gentle rocking never turns the icon edge-on, even on a narrow phone screen.
   badge.rotation.set(.24+(reduced?0:Math.sin(s.time*1.1)*.07),reduced?0:Math.sin(s.time*.8)*.1,-.15+(reduced?0:Math.cos(s.time*.9)*.055));
  }
 }
 return {root,draw};
}
