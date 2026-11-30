import * as THREE from 'three';
import {blindSpotLit,type BlindSpotState} from './blind-spot.ts';
/** A narrow amber LED lens at the inner edge of each mirror, without symbols.
 * Child meshes sit above the reflection and disappear with the cockpit during
 * rear-view rendering, so the lamps cannot recursively reflect themselves. */
export function createMirrorWarnings(glass:THREE.Mesh[]){
 function capsule(width:number,height:number){
  const r=width/2,y=height/2-r,shape=new THREE.Shape();
  shape.moveTo(-r,-y);shape.lineTo(-r,y);shape.quadraticCurveTo(-r,y+r,0,y+r);shape.quadraticCurveTo(r,y+r,r,y);
  shape.lineTo(r,-y);shape.quadraticCurveTo(r,-y-r,0,-y-r);shape.quadraticCurveTo(-r,-y-r,-r,-y);shape.closePath();
  return new THREE.ShapeGeometry(shape);
 }
 const lights=glass.map((mirror,index)=>{
  const side=index===0?-1:1,group=new THREE.Group();group.name=(side<0?'left':'right')+'-blind-spot-warning';group.position.set(-side*.105,0,.008);group.visible=false;group.scale.setScalar(1.15);
  const dark=new THREE.MeshBasicMaterial({color:'#170e05',toneMapped:false,fog:false});
  const bezel=new THREE.Mesh(capsule(.028,.069),dark);bezel.name='blind-spot-lamp-bezel';group.add(bezel);
  const amber=new THREE.MeshBasicMaterial({color:new THREE.Color(1.2,.2,.003),toneMapped:false,fog:false,depthWrite:true});
  const lens=new THREE.Mesh(capsule(.019,.06),amber);lens.name='blind-spot-lamp-lens';lens.position.z=.003;group.add(lens);
  const glowMaterial=amber.clone();glowMaterial.transparent=true;glowMaterial.opacity=.2;glowMaterial.depthWrite=false;glowMaterial.blending=THREE.AdditiveBlending;
  const glow=new THREE.Mesh(lens.geometry,glowMaterial);glow.name='blind-spot-lamp-glow';glow.scale.set(1.6,1.2,1);glow.position.z=.001;group.add(glow);
  mirror.add(group);return group;
 });
 return {lights,update(state:BlindSpotState,time:number,reducedMotion=false){
  lights[0].visible=blindSpotLit(state.left,time,reducedMotion);lights[1].visible=blindSpotLit(state.right,time,reducedMotion);
 }};
}
