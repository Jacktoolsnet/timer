import {firingCooldown} from './invaders-powerups.ts';
import {createInvadersWeaponSelector} from './invaders-weapon-selector.ts';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {ClassicRun} from './classic-invaders-engine.ts';
import type {Language} from './i18n';

export const cockpitCopy={
 en:{systems:'SYSTEMS',wave:'WAVE',enemies:'CONTACTS',charge:'CAPACITOR',ready:'READY',cycling:'CHARGING'},
 de:{systems:'SYSTEME',wave:'WELLE',enemies:'KONTAKTE',charge:'KONDENSATOR',ready:'BEREIT',cycling:'LÄDT'},
 es:{systems:'SISTEMAS',wave:'OLEADA',enemies:'CONTACTOS',charge:'CONDENSADOR',ready:'LISTO',cycling:'CARGANDO'},
 fr:{systems:'SYSTÈMES',wave:'VAGUE',enemies:'CONTACTS',charge:'CONDENSATEUR',ready:'PRÊT',cycling:'CHARGE'},
} satisfies Record<Language,Record<string,string>>;

export const CLASSIC_COCKPIT_ASPECT=1.65;
export const CLASSIC_COCKPIT_FOV=62;

/** An isolated camera-space cockpit. Telemetry and effects never change game state. */
export function createClassicCockpit(canvas?:HTMLCanvasElement,lang:Language='en'){
 const scene=new T.Scene();scene.name='detailed-defence-cockpit';
 scene.add(new T.HemisphereLight('#bedaff','#10192c',2.4));
 const key=new T.DirectionalLight('#e4f4ff',3.2);key.position.set(-2,3,2);scene.add(key);
 const fill=new T.PointLight('#38bedf',2.4,8);fill.position.set(.9,-.3,-1.2);scene.add(fill);
 const material=(color:string,roughness=.45,metalness=.6)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const materials={armor:material('#283b54'),titanium:material('#7c94ae',.3,.7),dark:material('#080f1c',.6,.3),rim:material('#415a75'),
  cyan:new T.MeshBasicMaterial({color:'#61eafa',toneMapped:false}),amber:new T.MeshBasicMaterial({color:'#edb965',toneMapped:false}),
  white:new T.MeshBasicMaterial({color:'#d2f9ff',toneMapped:false})};
 type Batch=keyof typeof materials;
 const body=new T.Group(),gun=new T.Group(),twin=new T.Group(),cradle=new T.Group(),frame=new T.Group();body.name='armoured-turret-tub';gun.name='single-ion-cannon';twin.name='twin-ion-cannon';cradle.name='weapon-change-cradle';frame.name='canopy-frame';scene.add(body,gun,twin,cradle,frame);
 for(const module of [gun,twin,cradle]){module.position.set(0,-.84,-2.5);module.scale.setScalar(.78);module.rotation.x=.15;}twin.visible=false;
 const pose=new T.Object3D(),batches=new Map<T.Group,Record<Batch,T.BufferGeometry[]>>();
 for(const parent of [body,gun,twin,cradle,frame])batches.set(parent,{armor:[],titanium:[],dark:[],rim:[],cyan:[],amber:[],white:[]});
 const add=(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,x=0,y=0,z=0)=>{const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
 function piece(parent:T.Group,batch:Batch,g:T.BufferGeometry,p:[number,number,number],r:[number,number,number]=[0,0,0]){
  const geometry=g.index?g.toNonIndexed():g;if(geometry!==g)g.dispose();pose.position.set(...p);pose.rotation.set(...r);pose.scale.setScalar(1);pose.updateMatrix();geometry.applyMatrix4(pose.matrix);batches.get(parent)![batch].push(geometry);
 }
 function panel(w:number,h:number,d:number){const shape=new T.Shape(),c=Math.min(.09,w*.12,h*.2);shape.moveTo(-w/2+c,-h/2);for(const [x,y] of [[w/2-c,-h/2],[w/2,-h/2+c],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c],[-w/2,-h/2+c]])shape.lineTo(x,y);shape.closePath();const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,steps:1});g.translate(0,0,-d/2);return g;}
 const box=(parent:T.Group,batch:Batch,w:number,h:number,d:number,x:number,y:number,z:number,r:[number,number,number]=[0,0,0])=>piece(parent,batch,new T.BoxGeometry(w,h,d),[x,y,z],r);
 const ring=(parent:T.Group,batch:Batch,radius:number,tube:number,x:number,y:number,z:number)=>piece(parent,batch,new T.TorusGeometry(radius,tube,6,24),[x,y,z]);
 // Chamfered armour, recessed seams and layered console shoulders.
 // Keep the upper console edge fixed, but let its lower armour reach beyond
 // the camera frustum on tall phones instead of revealing space below it.
 const lowerArmour=add(panel(3.9,.7,.5),materials.armor,body,0,-1.25,-1.65);lowerArmour.name='cockpit-lower-armour';
 piece(body,'dark',panel(2.95,.38,.16),[0,-.99,-1.35]);
 box(body,'titanium',2.9,.045,.08,0,-.86,-1.43);
 for(const side of [-1,1]){
  piece(body,'armor',panel(.87,.64,.18),[side*.97,-.72,-1.64],[0,side*-.13,side*-.055]);
  piece(body,'dark',panel(.75,.49,.05),[side*.97,-.69,-1.52],[0,side*-.13,side*-.055]);
  box(body,'rim',.24,.6,2.1,side*1.43,-1.1,-1.9,[0,0,-side*.12]);
  box(body,'dark',.16,.5,1.8,side*1.49,-.93,-1.9);
  box(body,'cyan',.028,.028,1.65,side*1.49,-.75,-1.88);
  // Double-skinned canopy pillars, bolts and inspection cuts, not luminous sticks.
  box(frame,'dark',.19,2.7,.18,side*1.7,.12,-2.7,[0,0,-side*.18]);
  box(frame,'titanium',.055,2.7,.08,side*1.76,.12,-2.6,[0,0,-side*.18]);
  box(frame,'cyan',.018,2.46,.025,side*1.64,.12,-2.59,[0,0,-side*.18]);
  for(let i=0;i<8;i++)box(frame,'rim',.105,.035,.04,side*1.7,-.85+i*.28,-2.57,[0,0,-side*.18]);
  for(const x of [side*.64,side*1.29])for(const y of [-.47,-.92])piece(body,'titanium',new T.CylinderGeometry(.026,.026,.014,6),[x,y,-1.49],[Math.PI/2,0,0]);
  for(let i=0;i<6;i++)box(body,'dark',.2,.018,.025,side*1.4,-.78-i*.04,-1.18);
  box(body,'dark',.28,.06,.07,side*.97,-.425,-1.525);
  box(body,'rim',.29,.065,.012,side*.97,-.425,-1.485);
  // Raised handgrips and armoured hydraulic attachments.
  piece(body,'rim',new T.CylinderGeometry(.06,.08,.28,10),[side*.43,-.91,-1.28],[0,0,side*.18]);
  piece(body,'dark',new T.CylinderGeometry(.075,.075,.19,10),[side*.45,-.76,-1.28],[0,0,side*.18]);
  box(body,'amber',.055,.025,.055,side*.46,-.655,-1.27);
 }
 // A fixed armoured hinge supports interchangeable single and twin receivers.
 piece(cradle,'titanium',new T.CylinderGeometry(.38,.47,.23,24),[0,-.19,.47]);
 piece(cradle,'dark',new T.CylinderGeometry(.3,.34,.14,24),[0,-.055,.47]);
 piece(gun,'armor',panel(.62,.42,1.05),[0,.045,.24]);
 box(gun,'rim',.45,.055,.9,0,.29,.2);
 box(gun,'dark',.32,.018,.55,0,.33,.23);
 piece(gun,'cyan',new T.CylinderGeometry(.065,.065,.016,16),[0,.35,.2]);
 piece(gun,'titanium',new T.TorusGeometry(.09,.013,6,20),[0,.354,.2],[Math.PI/2,0,0]);
 for(const x of [-.13,.13])for(const z of [.02,.42])piece(gun,'titanium',new T.CylinderGeometry(.017,.017,.013,6),[x,.347,z]);
 for(let i=0;i<4;i++)box(gun,'cyan',.018,.012,.08,(i-1.5)*.045,.344,-.025);
 piece(gun,'dark',panel(.38,.22,.02),[0,.13,.786]);
 for(let i=0;i<5;i++)box(gun,'cyan',.035,.035,.01,(i-2)*.054,.13,.83);

 for(const side of [-1,1]){
  box(gun,'dark',.18,.27,1.1,side*.29,.025,-.03);
  box(gun,'titanium',.045,.055,1.35,side*.29,.21,-.26);
  box(gun,'cyan',.018,.025,1.1,side*.319,.11,-.15);
  for(let i=0;i<7;i++)box(gun,'titanium',.09,.025,.045,side*.26,.245,.55-i*.12);
  piece(gun,'rim',new T.CylinderGeometry(.05,.05,.57,10),[side*.35,-.1,.38],[Math.PI/2,0,0]);
 }
 // The wider twin receiver reuses the same cached detail, with gold channels.
 for(const batch of Object.keys(materials) as Batch[])for(const geometry of batches.get(gun)![batch])batches.get(twin)![batch==='cyan'?'amber':batch].push(geometry.clone().scale(1.35,1,1));
 box(cradle,'armor',.94,.18,.8,0,-.3,.25);
 for(const side of [-1,1]){
  piece(cradle,'rim',new T.CylinderGeometry(.15,.15,.13,12),[side*.49,-.13,.37],[0,0,Math.PI/2]);
  box(cradle,'cyan',.035,.035,.28,side*.5,-.05,.34);
 }
 function barrel(parent:T.Group,x:number,size:number,energy:'cyan'|'amber'){
  const part=(batch:Batch,g:T.BufferGeometry,p:[number,number,number],r:[number,number,number]=[0,0,0])=>{
   g.rotateX(r[0]);g.rotateY(r[1]);g.rotateZ(r[2]);g.scale(size,size,1);piece(parent,batch,g,[x+p[0]*size,.04+(p[1]-.04)*size,p[2]]);
  };
  part('dark',new T.CylinderGeometry(.12,.17,1.6,16),[0,.04,-.85],[Math.PI/2,0,0]);
  for(let i=0;i<6;i++){
   const z=-.43-i*.19;
   part('titanium',new T.TorusGeometry(.185,.035,6,24),[0,.04,z]);part(energy,new T.TorusGeometry(.143,.015,6,24),[0,.04,z+.039]);
  }
  for(const side of [-1,1])part('armor',new T.BoxGeometry(.07,.15,1.25),[side*.195,.04,-.85]);
  part('titanium',new T.CylinderGeometry(.215,.19,.3,8),[0,.04,-1.59],[Math.PI/2,0,0]);
  part('dark',new T.CylinderGeometry(.155,.155,.018,16),[0,.04,-1.75],[Math.PI/2,0,0]);
  part('white',new T.TorusGeometry(.137,.018,6,24),[0,.04,-1.765]);part(energy,new T.TorusGeometry(.19,.012,6,24),[0,.04,-1.758]);
 }
 barrel(gun,0,1,'cyan');for(const x of [-.255,.255])barrel(twin,x,.82,'amber');
 // Right console: rotary selectors, guarded toggles and a segmented capacitor gauge.
 const selectors:T.Group[]=[];
 for(let i=0;i<3;i++){
  const x=.73+i*.23,y=-.65;
  ring(body,'titanium',.073,.008,x,y,-1.473);
  for(let tick=0;tick<7;tick++){const a=(tick/6)*Math.PI*1.5-Math.PI*.25;box(body,'amber',.013,.018,.006,x+Math.cos(a)*.09,y+Math.sin(a)*.09,-1.465,[0,0,a]);}
  const knob=new T.Group();knob.position.set(x,y,-1.445);knob.name='rotary-selector';body.add(knob);selectors.push(knob);
  add(new T.CylinderGeometry(.055,.055,.05,12),materials.dark,knob).rotation.x=Math.PI/2;
  add(new T.BoxGeometry(.012,.036,.012),materials.white,knob,0,.018,.029);
 }
 const indicators=new T.InstancedMesh(new T.BoxGeometry(.027,.018,.014),new T.MeshBasicMaterial({color:'white',toneMapped:false}),32);indicators.name='cockpit-status-leds';indicators.frustumCulled=false;indicators.instanceMatrix.setUsage(T.DynamicDrawUsage);body.add(indicators);
 for(let i=0;i<32;i++){
  const x=i<12?.69+(i%12)*.043:(i<22?-.55+(i-12)*.122:(i<27?-1:1)*(.88+((i-22)%5)*.045));
  const y=i<12?-.82:(i<22?-.91:-.425);
  pose.position.set(x,y,i<12?-1.445:i<22?-1.3:-1.47);pose.rotation.set(0,0,0);pose.scale.setScalar(1);pose.updateMatrix();indicators.setMatrixAt(i,pose.matrix);indicators.setColorAt(i,new T.Color('#5ce3f2'));
 }
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=side*(.66+i*.21);box(body,'rim',.1,.075,.025,x,-.97,-1.2);box(body,'amber',.035,.035,.035,x,-.96,-1.17);
 }
 // A single canvas-backed instrument: real wave/contacts/lives and weapon recharge.
 const labels=cockpitCopy[lang]??cockpitCopy.en,ctx=canvas?.getContext('2d')??null;
 if(canvas){canvas.width=768;canvas.height=352;}
 const texture=canvas&&ctx?new T.CanvasTexture(canvas):null;if(texture){texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;}
 const displayMaterial=new T.MeshBasicMaterial({color:texture?'#ffffff':'#18435a',map:texture,toneMapped:false});
 const display=add(new T.PlaneGeometry(.69,.316),displayMaterial,body,-.97,-.65,-1.465);display.name='live-system-display';display.rotation.y=.13;display.rotation.z=.055;
 // A small local flash only; no bloom, post-processing or whole-screen light pulse.
 const flashMaterial=new T.MeshBasicMaterial({color:'#98faff',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
 const flashes=[{parent:gun,x:0},...[-.255,.255].map(x=>({parent:twin,x}))].map(({parent,x})=>{
  const flash=add(new T.SphereGeometry(.12,12,8),flashMaterial,parent,x,.04,-1.8);flash.name=parent===gun?'local-muzzle-plasma':'twin-muzzle-plasma';flash.scale.set(1,1,2.5);flash.visible=false;return flash;
 });
 const pulseLight=new T.PointLight('#5ceaff',0,2.5,2);pulseLight.position.set(0,.1,-1.7);cradle.add(pulseLight);
 // The static hinge joins the console batches; switching adds no extra static draw calls.
 cradle.updateMatrix();for(const batch of Object.keys(materials) as Batch[]){for(const geometry of batches.get(cradle)![batch])batches.get(body)![batch].push(geometry.applyMatrix4(cradle.matrix));batches.get(cradle)![batch]=[];}
 // Both weapons are cached; only the currently raised module is drawn.
 for(const [parent,groups] of batches)for(const batch of Object.keys(groups) as Batch[]){const pieces=groups[batch];if(!pieces.length)continue;const g=mergeGeometries(pieces);if(!g)throw new Error('Cockpit geometry merge failed');const m=add(g,materials[batch],parent);m.name='cockpit-batch-'+batch;for(const p of pieces)p.dispose();}
 const selectWeapon=createInvadersWeaponSelector();
 let last:ClassicRun|undefined,lastDisplay=-Infinity,lastKey='';const colour=new T.Color();
 function draw(s:ClassicRun,reduced=false){
  if(last!==s||s.time<lastDisplay){lastDisplay=-Infinity;lastKey='';}last=s;
  const cycle=firingCooldown(s),charge=T.MathUtils.clamp(1-s.cooldown/cycle,0,1),pulse=reduced?0:T.MathUtils.clamp((s.cooldown-cycle*.73)/(cycle*.27),0,1);
  const weapon=selectWeapon(s,reduced);gun.visible=weapon.singleVisible;twin.visible=weapon.twinVisible;gun.rotation.x=.15+weapon.singleAngle;twin.rotation.x=.15+weapon.twinAngle;
  const firingPulse=weapon.changing||s.laserActive?0:pulse;for(const module of [gun,twin])module.position.z=-2.5+firingPulse*.075;
  for(const flash of flashes)flash.visible=firingPulse>0&&(flash.parent===gun?gun.visible:twin.visible);flashMaterial.opacity=firingPulse*.55;pulseLight.intensity=firingPulse*1.8;
  scene.userData.weapon=weapon.mode;scene.userData.weaponChanging=weapon.changing;scene.userData.weaponProgress=weapon.progress;
  selectors[0].rotation.z=-.8+s.vx*.028;selectors[1].rotation.z=-.6+charge*1.2;selectors[2].rotation.z=-.7+s.lives*.38;
  const breath=reduced?1:.72+.18*Math.sin(s.time*2.2);
  for(let i=0;i<32;i++){
   const lit=i<12?i/12<charge:i<22?(i-12)<s.lives*3:reduced||Math.sin(s.time*2+(i%5)*.7)>.1;
   colour.set(i<12?'#67f3ff':i<22?'#71dcb4':'#eab15a').multiplyScalar(lit?breath:.12);indicators.setColorAt(i,colour);
  }if(indicators.instanceColor)indicators.instanceColor.needsUpdate=true;
  const key=[s.wave,s.aliens.length,s.lives,Math.round(charge*12),s.phase,weapon.mode].join(':');
  if(ctx&&texture&&canvas&&(key!==lastKey||s.time-lastDisplay>=(reduced?.5:.1))){
   ctx.fillStyle='#061521';ctx.fillRect(0,0,768,352);ctx.strokeStyle='#285366';ctx.lineWidth=3;ctx.strokeRect(8,8,752,336);
   ctx.fillStyle='#6eb3c5';ctx.font='20px monospace';ctx.fillText(labels.systems,28,43);ctx.textAlign='right';ctx.fillText(weapon.mode==='double'?'JT / ION-02':'JT / ION-01',738,43);ctx.textAlign='left';
   ctx.strokeStyle='#244654';ctx.beginPath();ctx.moveTo(28,60);ctx.lineTo(740,60);ctx.stroke();
   ctx.font='19px monospace';ctx.fillStyle='#8db4c4';ctx.fillText(labels.wave,28,99);ctx.fillText(labels.enemies,294,99);
   ctx.font='bold 76px monospace';ctx.fillStyle='#b9f9ff';ctx.fillText(String(s.wave).padStart(2,'0'),28,177);ctx.fillText(String(s.aliens.length).padStart(2,'0'),294,177);
   for(let i=0;i<3;i++){ctx.fillStyle=i<s.lives?'#f4b0d8':'#273244';ctx.fillRect(618+i*40,109,26,52);}
   ctx.font='18px monospace';ctx.fillStyle='#81bdcc';ctx.fillText(labels.charge,28,221);ctx.textAlign='right';ctx.fillStyle=charge>.94?'#8aefca':'#eec37b';ctx.fillText(charge>.94?labels.ready:labels.cycling,738,221);ctx.textAlign='left';
   for(let i=0;i<24;i++){ctx.fillStyle=i/24<charge?'#66deef':'#18313e';ctx.fillRect(28+i*29.7,239,24,20);}
   ctx.strokeStyle='#3c899c';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<120;i++){const x=28+i*5.95,y=302+(reduced?0:Math.sin(i*.22+s.time*2)*4+Math.sin(i*.7-s.time*4)*(1-charge)*12);if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
   if(!reduced){ctx.fillStyle='#97f7ff08';ctx.fillRect(12,65+(s.time*28)%265,744,3);}
   texture.needsUpdate=true;lastDisplay=s.time;lastKey=key;
  }
  scene.userData.charge=charge;scene.userData.wave=s.wave;scene.userData.contacts=s.aliens.length;scene.userData.telemetry=key;scene.userData.reducedMotion=reduced;
 }
 function setAspect(aspect:number){
  const fit=Math.min(1,aspect/CLASSIC_COCKPIT_ASPECT),verticalFit=T.MathUtils.lerp(fit,1,T.MathUtils.clamp((aspect-.75)/.5,0,1));
  scene.scale.set(.5*fit,.5*verticalFit,.5);scene.position.y=-.11*(1-verticalFit);frame.scale.y=1/verticalFit;
  const armourRearDepth=(-lowerArmour.position.z+.25)*scene.scale.z;
  const bottom=(-armourRearDepth*Math.tan(T.MathUtils.degToRad(CLASSIC_COCKPIT_FOV/2))-.02-scene.position.y)/scene.scale.y;
  const armourHeight=Math.max(.7,-.9-bottom);
  lowerArmour.scale.y=armourHeight/.7;lowerArmour.position.y=-.9-armourHeight/2;
 }
 return {scene,gun,twin,draw,texture,setAspect,dispose(){texture?.dispose();}};
}
