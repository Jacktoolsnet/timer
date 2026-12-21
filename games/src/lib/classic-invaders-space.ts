import {WAVE_MOODS,waveMood,waveMoodBlend} from './invaders-wave-flow.ts';
import {createPowerVisuals} from './invaders-power-visuals.ts';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {invaderRole,invaderModelIndex,invaderCharge} from './invaders-roles.ts';
import {createInvaderModels} from './classic-invader-models.ts';
import {PLAYER_Z,BONUS_Z,type ClassicRun} from './classic-invaders-engine.ts';
import {orientClassicBattle,classicSpacePoint,classicRockPoint,classicFlightHeight,classicStackPoint,classicFormationProgress,classicHostileMuzzle,classicHostileBoltPoint,CLASSIC_EYE_Y,CLASSIC_ROCK_BASE_HEIGHT,CLASSIC_ROCK_IMPACT_HEIGHT,CLASSIC_VIEW_CENTER_Z,CLASSIC_SPACE_LATERAL_SCALE} from './classic-invaders-view.ts';

/** The main view is a genuine volume. The small tactical board is rendered separately. */
export function createClassicSpace(models=createInvaderModels()){
 const scene=new T.Scene();scene.background=new T.Color('#020612');
 const turn=new T.Group(),root=new T.Group();scene.add(turn);turn.add(root);orientClassicBattle(turn);root.position.z=-PLAYER_Z;root.scale.x=CLASSIC_SPACE_LATERAL_SCALE;turn.updateMatrixWorld(true);
 const ambient=new T.HemisphereLight('#a9c8ff','#161a30',1.5);scene.add(ambient);
 const keyLight=new T.DirectionalLight('#daeafa',3.1);keyLight.position.set(-25,-50,12);scene.add(keyLight);
 const rim=new T.DirectionalLight('#9aa7d9',1.3);rim.position.set(20,12,-30);scene.add(rim);
 const cockpitLight=new T.PointLight('#67e9ff',12,45,2);scene.add(cockpitLight);
 const metal=(color:string,glow='#000000')=>new T.MeshStandardMaterial({color,roughness:.48,metalness:.5,emissive:glow,emissiveIntensity:.23});
 const rockMaterial=new T.MeshStandardMaterial({color:'#8694a7',roughness:.94,metalness:.08,flatShading:true});
 const oreMaterial=new T.MeshStandardMaterial({color:'#79e6eb',emissive:'#247b86',emissiveIntensity:.5,roughness:.35,metalness:.5});
 const add=(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=root)=>{const o=new T.Mesh(g,m);parent.add(o);return o;};

 // Four shared, opaque batches per caste; map and cockpit reuse the same assets.
 function ship(){const model=models.create(root);return {...model,id:-1,x:0,z:0,fromX:0,fromZ:0,toX:0,toZ:0,at:0};}
 const ships=Array.from({length:32},ship),bonus=ship();bonus.group.name='volumetric-bonus-cruiser';bonus.setVariant(4);

 // Fractured, thick asteroid chunks. Missing simulation cells remove actual rock
 // volume, rather than painting transparent holes on a billboard or a texture.
 function asteroidGeometry(radius:number,variant=0){
  const g=new T.IcosahedronGeometry(radius,1),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=1+.14*Math.sin(x*13+y*11+z*17+variant)+.08*Math.sin(x*31-y*29+z*19);p.setXYZ(i,x*noise,y*noise,z*noise);}
  g.computeVertexNormals();return g;
 }
 const rockGeometry=asteroidGeometry(.37),rocks=new T.InstancedMesh(rockGeometry,rockMaterial,216),ore=new T.InstancedMesh(new T.OctahedronGeometry(.09),oreMaterial,216);
 rocks.name='floating-asteroid-cover';ore.name='asteroid-minerals';
 const shotMaterial=new T.MeshBasicMaterial({color:'white',toneMapped:false});
 const coreGeometry=new T.CylinderGeometry(.045,.065,1.35,8);coreGeometry.rotateX(Math.PI/2);
 const haloGeometry=new T.CylinderGeometry(.17,.13,1.65,8);haloGeometry.rotateX(Math.PI/2);
 const haloMaterial=new T.MeshBasicMaterial({color:'white',transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const ringPieces=[-.42,.42].map(z=>new T.TorusGeometry(.14,.02,5,12).translate(0,0,z)),pulseRingsGeometry=mergeGeometries(ringPieces)!;for(const g of ringPieces)g.dispose();
 const bolts=new T.InstancedMesh(coreGeometry,shotMaterial,20),halos=new T.InstancedMesh(haloGeometry,haloMaterial,20),pulseRings=new T.InstancedMesh(pulseRingsGeometry,new T.MeshBasicMaterial({color:'white',transparent:true,opacity:.45,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),20),sparks=new T.InstancedMesh(new T.OctahedronGeometry(.12),shotMaterial,160);
 const coverGlow=new T.InstancedMesh(rockGeometry,new T.MeshBasicMaterial({color:'white',transparent:true,opacity:.6,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),216);coverGlow.name='asteroid-hit-glow';
 const damageLines=new T.InstancedMesh(rockGeometry,new T.MeshBasicMaterial({color:'#eaa462',wireframe:true,toneMapped:false}),216);
 const impactGeometry=new T.RingGeometry(.28,.39,24);impactGeometry.rotateX(-Math.PI/2);
 const coverPulses=new T.InstancedMesh(impactGeometry,new T.MeshBasicMaterial({color:'#ffd59a',transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),16);
 damageLines.name='asteroid-damage-lines';coverPulses.name='asteroid-hit-pulses';
 bolts.name='plasma-core';halos.name='plasma-halo';pulseRings.name='plasma-pulse-rings';sparks.name='impact-sparks';
 for(const o of [rocks,ore,damageLines,coverGlow,coverPulses,bolts,halos,pulseRings,sparks]){o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,new T.Color('white'));root.add(o);}
 const decorative:T.Mesh[]=[];
 for(let i=0;i<14;i++){
  const r=add(asteroidGeometry(1.1+(i%3)*.35,i*.7),rockMaterial);r.name='outer-asteroid-belt';
  classicSpacePoint((i%2?1:-1)*(22+(i%4)*2.1),-13+(i%7)*4,6+(i%5)*2.4,r.position);r.scale.set(1,1.15+(i%3)*.35,.8);r.rotation.set(i*.8,i*.3,i*.9);decorative.push(r);
 }
 let seed=8123;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const stars=new Float32Array(1100*3);
 for(let i=0;i<1100;i++){const y=random()*2-1,a=random()*Math.PI*2,r=110+random()*60,side=Math.sqrt(1-y*y);stars.set([r*side*Math.cos(a),r*y,r*side*Math.sin(a)],i*3);}
 const sky=new T.BufferGeometry();sky.setAttribute('position',new T.BufferAttribute(stars,3));const starMaterial=new T.PointsMaterial({color:'#a9c9ed',size:1.2,sizeAttenuation:false});scene.add(new T.Points(sky,starMaterial));
 // A distant sphere, not a background image, reinforces the near/middle/far layers.
 const planet=add(new T.SphereGeometry(17,24,16),metal('#132942','#07162b'),scene);planet.position.set(48,65,-63);
 // Cached distant orbital arcs provide depth without adding anything to the
 // firing lane. Lighting blends only during the automatic intermission.
 const orbitMaterial=new T.MeshBasicMaterial({color:'#789ac9',transparent:true,opacity:.13,depthWrite:false,toneMapped:false});
 const orbitGeometry=new T.TorusGeometry(23,.055,4,80);
 const orbits=Array.from({length:2},(_,i)=>{const ring=add(orbitGeometry,orbitMaterial,scene);ring.name='distant-orbital-arc';ring.position.copy(planet.position);ring.rotation.set(.7+i*.65,.3,i*.8);return ring;});
 const moodColors=WAVE_MOODS.map(m=>({sky:new T.Color(m.sky),key:new T.Color(m.key),rim:new T.Color(m.rim),stars:new T.Color(m.stars),planet:new T.Color(m.planet)}));
 const supplies=createPowerVisuals(root);
 const rayMaterial=new T.MeshBasicMaterial({color:'#efb7ff',toneMapped:false});
 const laserRay=add(new T.CylinderGeometry(.065,.065,1,8),rayMaterial);laserRay.name='continuous-laser-core';
 const laserGlow=add(new T.CylinderGeometry(.18,.18,1,8),new T.MeshBasicMaterial({color:'#d65cff',transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));laserGlow.name='continuous-laser-halo';
 const links=new T.InstancedMesh(new T.CylinderGeometry(.045,.045,1,6),new T.MeshBasicMaterial({color:'#c7ff79',toneMapped:false}),12);links.name='split-shot-arcs';links.frustumCulled=false;root.add(links);
 const rayStart=new T.Vector3(),rayEnd=new T.Vector3(),rayDirection=new T.Vector3(),up=new T.Vector3(0,1,0);
 const clashRings=new T.InstancedMesh(new T.RingGeometry(.72,1,6),new T.MeshBasicMaterial({color:'white',transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide}),32);
 const clashCores=new T.InstancedMesh(new T.IcosahedronGeometry(.15,1),new T.MeshBasicMaterial({color:'#e4ffff',toneMapped:false}),16);
 clashRings.name='shot-neutralisation-rings';clashCores.name='shot-neutralisation-cores';
 for(const mesh of [clashRings,clashCores]){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);}
 clashRings.setColorAt(0,new T.Color('white'));
 const hostileOrigins=new Map<number,T.Vector3>();
 const dummy=new T.Object3D(),color=new T.Color(),ahead=new T.Vector3(),glowScale=new T.Vector3(1.012,1.012,1.012);let last:ClassicRun|undefined,coverKey:string|undefined;
 let coverPieces:{center:number;matrix:T.Matrix4}[]=[];
 const shelterCenter=(x:number)=>[-10.5,-3.5,3.5,10.5].reduce((best,center)=>Math.abs(center-x)<Math.abs(best-x)?center:best,-10.5);
 const hash=(id:number)=>{const n=Math.sin(id*127.1+311.7)*43758.5453;return n-Math.floor(n);};
 function finish(o:T.InstancedMesh){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}
 function draw(s:ClassicRun,reduced=false){
  const mood=waveMood(s.wave),next=waveMood(s.wave+1),blend=waveMoodBlend(s.phase,s.waveDelay,reduced),from=moodColors[WAVE_MOODS.indexOf(mood)],to=moodColors[WAVE_MOODS.indexOf(next)];
  (scene.background as T.Color).lerpColors(from.sky,to.sky,blend);keyLight.color.lerpColors(from.key,to.key,blend);rim.color.lerpColors(from.rim,to.rim,blend);starMaterial.color.lerpColors(from.stars,to.stars,blend);(planet.material as T.MeshStandardMaterial).color.lerpColors(from.planet,to.planet,blend);orbitMaterial.color.lerpColors(from.rim,to.rim,blend);
  scene.userData.waveMood=mood.id;scene.userData.nextMood=next.id;scene.userData.moodBlend=blend;
  for(let i=0;i<orbits.length;i++)orbits[i].rotation.z=i*.8+(reduced?0:s.time*.008);

  if(last!==s){hostileOrigins.clear();coverKey=undefined;for(const o of ships)o.id=-1;}last=s;
  const key=s.shields.map(c=>c.hp).join('');
  if(coverKey!==key){coverKey=key;coverPieces=[];let n=0,crystals=0,damaged=0;
   for(const c of s.shields)if(c.hp>0){
    const center=shelterCenter(c.x),nx=(c.x-center)/2,nz=(c.z-9.17)/1.5;
    const dome=Math.sqrt(Math.max(0,1-nx*nx*.7-nz*nz*.55)),h=CLASSIC_ROCK_BASE_HEIGHT+1.1*dome+(hash(c.id)-.5)*.25;
    classicRockPoint(c.x,c.z,h,dummy.position);dummy.rotation.set(hash(c.id+2)*.35,hash(c.id+5)*6.28,hash(c.id+7)*.35);dummy.scale.set(1.2+hash(c.id+1)*.25,1.8+hash(c.id+3)*.65,1.15+hash(c.id+4)*.2);if(c.hp===1)dummy.scale.multiplyScalar(.74);dummy.updateMatrix();rocks.setMatrixAt(n,dummy.matrix);coverPieces.push({center,matrix:dummy.matrix.clone()});
    color.setHSL(c.hp===1?.075:.59+hash(c.id)*.06,c.hp===1?.22:.12+hash(c.id+2)*.1,c.hp===1?.47:.43+hash(c.id+6)*.17);rocks.setColorAt(n++,color);
    if(c.hp===1){dummy.scale.multiplyScalar(1.006);dummy.updateMatrix();damageLines.setMatrixAt(damaged,dummy.matrix);damageLines.setColorAt(damaged++,color.set('#eaa462'));}
    if(c.id%5===0){classicRockPoint(c.x,c.z,h+.9,dummy.position);dummy.scale.set(.7,1.8,.7);dummy.updateMatrix();ore.setMatrixAt(crystals,dummy.matrix);ore.setColorAt(crystals++,color.set(c.hp===1?'#e1ac79':'#83d8df'));}
   }rocks.count=n;ore.count=crystals;damageLines.count=damaged;finish(rocks);finish(ore);finish(damageLines);
  }
  // Illuminate only the struck pile. Repeated hits refresh its short glow;
  // no blinking cycle or full-screen flash, and nothing persists after fading.
  const hitStrength=new Map<number,number>();
  for(const hit of s.coverImpacts){const center=shelterCenter(hit.x);hitStrength.set(center,Math.max(hitStrength.get(center)??0,hit.life/.32));}
  let glowing=0;
  for(const piece of coverPieces){
   const strength=hitStrength.get(piece.center)??0;if(strength<=0)continue;
   dummy.matrix.copy(piece.matrix);dummy.matrix.scale(glowScale);
   coverGlow.setMatrixAt(glowing,dummy.matrix);coverGlow.setColorAt(glowing++,color.set('#ff263e').multiplyScalar(strength*(reduced?.4:1.6)));
  }
  coverGlow.count=glowing;finish(coverGlow);
  const progress=classicFormationProgress(s.aliens);models.animate(s.time,reduced);
  laserRay.visible=laserGlow.visible=s.laserActive&&s.phase==='playing';
  if(laserRay.visible){
   classicStackPoint(s.x,PLAYER_Z-1.1,s.x,progress,rayStart);rayStart.z+=1.5;if(s.laserBlock==='rock')classicRockPoint(s.x,s.laserEnd,CLASSIC_ROCK_IMPACT_HEIGHT,rayEnd);else classicStackPoint(s.x,s.laserEnd,s.x,progress,rayEnd);
   // Offset only the near muzzle: a ray exactly on the upward sightline
   // projects to a dot. The far endpoint remains on the real firing column.
   rayDirection.subVectors(rayEnd,rayStart);const length=rayDirection.length();rayDirection.normalize();
   for(const ray of [laserRay,laserGlow]){ray.position.copy(rayStart).add(rayEnd).multiplyScalar(.5);ray.quaternion.setFromUnitVectors(up,rayDirection);ray.scale.set(1,length,1);}
  }
  links.count=Math.min(12,s.splitLinks.length);
  for(let i=0;i<links.count;i++){const link=s.splitLinks[i];classicStackPoint(link.x,link.z,s.x,progress,rayStart);classicStackPoint(link.toX,link.toZ,s.x,progress,rayEnd);rayDirection.subVectors(rayEnd,rayStart);const length=rayDirection.length();rayDirection.normalize();dummy.position.copy(rayStart).add(rayEnd).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,rayDirection);dummy.scale.set(Math.min(1,link.life/.08),length,Math.min(1,link.life/.08));dummy.updateMatrix();links.setMatrixAt(i,dummy.matrix);}links.instanceMatrix.needsUpdate=true;

  clashCores.count=Math.min(16,s.clashImpacts.length);clashRings.count=clashCores.count*2;
  for(let i=0;i<clashCores.count;i++){
   const hit=s.clashImpacts[i],age=1-hit.life/.42;
   classicStackPoint(hit.x,hit.z,s.x,progress,dummy.position);
   const distance=Math.max(0,-CLASSIC_EYE_Y-dummy.position.y),safe=Math.min(1,distance/12),fade=Math.min(1,hit.life/.14);
   dummy.rotation.set(0,0,0);dummy.scale.setScalar(safe*fade*(reduced?.5:1-age*.6));dummy.updateMatrix();clashCores.setMatrixAt(i,dummy.matrix);
   for(let side=0;side<2;side++){
    const size=safe*fade*(reduced?.38:.22+age*(side?.8:1.35));
    dummy.rotation.set(Math.PI/2,0,side*Math.PI/6+(reduced?0:age*(side?-1:1)));dummy.scale.setScalar(size);dummy.updateMatrix();clashRings.setMatrixAt(i*2+side,dummy.matrix);clashRings.setColorAt(i*2+side,color.set(side?'#e592ff':'#8cffff').multiplyScalar(reduced?.55:1));
   }
  }finish(clashCores);finish(clashRings);
  let nearest=Infinity,farthest=-Infinity;
  for(let i=0;i<ships.length;i++){
   const o=ships[i],a=s.aliens[i];o.group.visible=!!a;if(!a)continue;
   if(o.id!==a.id||s.time<o.at){o.id=a.id;o.x=o.fromX=o.toX=a.x;o.z=o.fromZ=o.toZ=a.z;o.at=s.time;}
   else if(o.toX!==a.x||o.toZ!==a.z){o.fromX=o.x;o.fromZ=o.z;o.toX=a.x;o.toZ=a.z;o.at=s.time;}
   const t=reduced?1:Math.min(1,(s.time-o.at)/.095);o.x=o.fromX+(o.toX-o.fromX)*t;o.z=o.fromZ+(o.toZ-o.fromZ)*t;
   classicStackPoint(o.x,o.z,s.x,progress,o.group.position);
   // One rigid underside pose per column: the nearer solid hull occludes the
   // smaller layers behind it without hiding or removing any higher enemy.
   o.group.rotation.set(.035,0,.025*Math.sin(a.col*.8)+(reduced?0:Math.sin(s.time*.65+a.col)*.012));o.group.scale.setScalar(1);
   o.group.userData.col=a.col;o.group.userData.row=a.row;o.group.userData.alienId=a.id;o.group.userData.underside=true;o.setVariant(invaderModelIndex(a,s.wave));o.setBattleState(a.hp,invaderCharge(a));o.group.userData.role=invaderRole(a,s.wave);
   const h=o.group.position.y;
   nearest=Math.min(nearest,-CLASSIC_EYE_Y-h);farthest=Math.max(farthest,-CLASSIC_EYE_Y-h);
  }
  // Keep the bonus target on the same visible firing line as its collision path.
  bonus.group.visible=!!s.ufo;if(s.ufo){classicStackPoint(s.ufo.x,BONUS_Z,s.x,progress,bonus.group.position);bonus.group.scale.set(1.65,1.25,1.3);bonus.group.rotation.set(.2,s.time*.1,0);}
  supplies.draw(s,(p,target)=>classicStackPoint(p.x,p.z,s.x,progress,target),.85,reduced);
  for(const badge of supplies.root.children)badge.scale.multiplyScalar(Math.min(1,Math.max(.12,(-CLASSIC_EYE_Y-badge.position.y)/12)));
  bolts.count=halos.count=pulseRings.count=s.bolts.length;
  // Capture the actually drawn muzzle, including the formation's short movement
  // interpolation. Once launched, a beam never follows a later ship/player pose.
  for(const id of hostileOrigins.keys())if(!s.bolts.some(b=>!b.friendly&&b.id===id))hostileOrigins.delete(id);
  for(let i=0;i<s.bolts.length;i++){const b=s.bolts[i];
   if(b.friendly){
    classicStackPoint(b.x,b.z,s.x,progress,dummy.position);classicStackPoint(b.x,b.z-.1,s.x,progress,ahead);
    const frontDistance=-CLASSIC_EYE_Y-classicFlightHeight(Math.min(PLAYER_Z-.1,-8.7+progress));
    for(const p of [dummy.position,ahead])p.z+=2*(1-T.MathUtils.clamp((-CLASSIC_EYE_Y-p.y-2)/Math.max(.1,frontDistance-2),0,1));
   }else{
    if(b.launch&&!hostileOrigins.has(b.id)){
     const origin=classicHostileMuzzle(b.launch,!!b.heavy),source=ships.find(ship=>ship.group.visible&&ship.group.userData.alienId===b.launch!.alienId);
     if(source)origin.set(b.launch.muzzleX,b.heavy?1.56:1.18,b.heavy?.68:.64).applyQuaternion(source.group.quaternion).add(source.group.position);
     hostileOrigins.set(b.id,origin);
    }
    const origin=hostileOrigins.get(b.id);
    classicHostileBoltPoint(b,s.x,progress,dummy.position,origin);classicHostileBoltPoint(b,s.x,progress,ahead,origin,b.z+.1);
   }
   dummy.lookAt(ahead);dummy.scale.set(b.friendly?1:b.heavy?1.9:1.6,b.friendly?1:b.heavy?1.9:1.6,1);dummy.updateMatrix();bolts.setMatrixAt(i,dummy.matrix);bolts.setColorAt(i,color.set(b.friendly?'#e7ffff':b.heavy?'#fff1c4':'#ffe0eb'));halos.setMatrixAt(i,dummy.matrix);halos.setColorAt(i,color.set(b.friendly?'#28c6ff':b.heavy?'#ffbf43':'#ff387c'));pulseRings.setMatrixAt(i,dummy.matrix);pulseRings.setColorAt(i,color.set(b.friendly?'#65ecff':b.heavy?'#ffe39a':'#ff86b3'));}finish(bolts);finish(halos);finish(pulseRings);
  coverPulses.count=Math.min(reduced?4:16,s.coverImpacts.length);
  for(let i=0;i<coverPulses.count;i++){
   const hit=s.coverImpacts[i],age=1-hit.life/.32;
   classicRockPoint(hit.x,hit.z,CLASSIC_ROCK_IMPACT_HEIGHT,dummy.position);dummy.rotation.set(0,0,0);
   dummy.scale.setScalar((reduced?.65:.55+age*1.6)*Math.min(1,hit.life/.08));dummy.updateMatrix();coverPulses.setMatrixAt(i,dummy.matrix);
   coverPulses.setColorAt(i,color.set('#ffd59a').multiplyScalar(Math.min(1,hit.life/.12)));
  }finish(coverPulses);
  sparks.count=Math.min(reduced?18:160,s.fragments.length);
  for(let i=0;i<sparks.count;i++){const f=s.fragments[i];if(f.surface==='rock')classicRockPoint(f.x,f.z,CLASSIC_ROCK_IMPACT_HEIGHT,dummy.position);else classicStackPoint(f.x,f.z,s.x,progress,dummy.position);dummy.position.y+=Math.sin(i)*f.life*2;dummy.position.z+=Math.cos(i*1.7)*f.life*.6;dummy.rotation.set(s.time*2,i,s.time*3);
   // Hull impacts occur very close to the eye. Cap their apparent size so a
   // handful of cyan fragments cannot become opaque, screen-filling polygons.
   const distance=Math.max(0,-CLASSIC_EYE_Y-dummy.position.y);
   dummy.scale.setScalar(Math.min(1,f.life*3)*Math.min(1,distance/(f.surface==='rock'?6:14)));dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);sparks.setColorAt(i,color.set(f.color==='cyan'?'#9cfaff':f.color==='pink'?'#ff8fd1':'#ffd89c'));}finish(sparks);
  for(let i=0;i<decorative.length;i++){const r=decorative[i];r.rotation.y=i*.3+(reduced?0:s.time*.025);}
  cockpitLight.position.set(-s.x*CLASSIC_SPACE_LATERAL_SCALE,CLASSIC_EYE_Y+1,CLASSIC_VIEW_CENTER_Z);scene.updateMatrixWorld(true);
  return {nearest:Number.isFinite(nearest)?nearest:0,farthest:Number.isFinite(farthest)?farthest:0,rocks:rocks.count,progress};
 }
 return {scene,root,draw};
}
