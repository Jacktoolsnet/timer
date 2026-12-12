import * as T from 'three';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {aimDirection,basis,mul,ORBIT_RADIUS,STATION_RADIUS,transitCruise,TRANSIT_SECONDS,enemyArrival,stationHealth,type InvadersRun,type V} from './invaders-engine.ts';
import {createInvadersCity} from './invaders-city.ts';
const tv=(v:V)=>new T.Vector3(v.x,v.y,v.z);
const ease=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const view=(direction:T.Vector3,up:T.Vector3)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),direction,up));
/** The radial-up cruise frame keeps the curved station below the cockpit.
 * Quaternion easing avoids roll flips when the flight path crosses a screen axis. */
export function orbitRotation(s:InvadersRun){
 const t=s.transit/TRANSIT_SECONDS,cruise=view(tv(transitCruise(s)),tv(s.n));
 if(t<.25){const initial=view(tv(s.fromAim),tv(basis(s.from).right).cross(tv(s.fromAim)));return initial.slerp(cruise,ease(t/.25));}
 if(t>.72)return cruise.slerp(view(tv(s.n),tv(basis(s.n).up)),ease((t-.72)/.28));
 return cruise;
}
/** No HDR post-processing: stable bounded materials, two explicit depth passes. */
export function createInvadersScene(canvas:HTMLCanvasElement,stage:HTMLElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.autoClear=false;
 const scene=new T.Scene();scene.background=new T.Color('#030719');const camera=new T.PerspectiveCamera(67,1,.1,700);
 scene.add(new T.HemisphereLight('#a6cfff','#574465',2.2));const sun=new T.DirectionalLight('#fff0d6',3);sun.position.set(80,40,60);scene.add(sun);
 const material=(color:string,glow?:string)=>new T.MeshStandardMaterial({color,roughness:.65,metalness:.5,emissive:glow??'#000000',emissiveIntensity:glow?.45:0});
 const silver=material('#b0bcca'),dark=material('#172537'),cyan=new T.MeshBasicMaterial({color:'#69edff',toneMapped:false}),pink=new T.MeshBasicMaterial({color:'#ff57bf',toneMapped:false});
 function mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=scene){const o=new T.Mesh(g,m);parent.add(o);return o;}
 // Texture detail carries most of the hull complexity: only one draw call for thousands of panels/windows.
 const textures:T.Texture[]=[];
 const texture=(size:number,paint:(c:CanvasRenderingContext2D)=>void,height=size)=>{const c=document.createElement('canvas');c.width=size;c.height=height;paint(c.getContext('2d')!);const t=new T.CanvasTexture(c);t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.push(t);return t;};
 let detailSeed=971;const detailRandom=()=>{detailSeed=(Math.imul(detailSeed,1664525)+1013904223)>>>0;return detailSeed/4294967296;};
 const plateMap=texture(1024,c=>{
  c.fillStyle='#182a3b';c.fillRect(0,0,1024,512);
  for(let y=0;y<16;y++)for(let x=0;x<32;x++){
   const px=x*32,py=y*32,tone=75+Math.floor(detailRandom()*45);c.fillStyle=`rgb(${tone*.65},${tone*.7+10},${tone*.75+18})`;c.fillRect(px+1,py+1,30,30);
   c.strokeStyle='#bacbd344';c.strokeRect(px+3,py+3,26,26);c.fillStyle='#152a3a';
   if((x+y)%5===0){for(let j=0;j<5;j++)c.fillRect(px+6,py+7+j*4,20,2);}
   else {for(let j=0;j<3;j++){c.fillStyle=detailRandom()>.25?'#6cdeee':'#253e53';c.fillRect(px+6+j*7,py+11,3,7);}c.fillStyle='#243341';c.fillRect(px+7,py+24,18,2);}
   if((x+3*y)%13===0){c.fillStyle='#dca16a';c.fillRect(px+4,py+4,7,2);}
  }
 },512);plateMap.colorSpace=T.SRGBColorSpace;
 const windowMap=texture(1024,c=>{c.fillStyle='#000';c.fillRect(0,0,1024,512);for(let y=0;y<16;y++)for(let x=0;x<32;x++){if((x+y)%5===0)continue;for(let j=0;j<3;j++){c.fillStyle=(x+y+j)%5?'#44bbd8':'#e5af64';c.fillRect(x*32+6+j*7,y*32+11,3,7);}}},512);windowMap.colorSpace=T.SRGBColorSpace;
 const hullMaterial=new T.MeshStandardMaterial({map:plateMap,bumpMap:plateMap,bumpScale:.065,roughness:.72,metalness:.65,emissive:'#94edff',emissiveMap:windowMap,emissiveIntensity:.3});
 const station=mesh(new T.SphereGeometry(STATION_RADIUS,96,64),hullMaterial);
 const wire=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(STATION_RADIUS+.035,3)),new T.LineBasicMaterial({color:'#244d66',transparent:true,opacity:.3}));scene.add(wire);
 const breaches:T.Mesh[]=[];
 for(const n of [new T.Vector3(1,0,0),new T.Vector3(-1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,-1,0),new T.Vector3(0,0,1),new T.Vector3(0,0,-1)]){
  const patch=mesh(new T.CircleGeometry(3,10),material('#100f1c','#ff601e'));patch.position.copy(n).multiplyScalar(STATION_RADIUS+.08);patch.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);breaches.push(patch);
 }
 const city=createInvadersCity(scene,textures);
 const starPositions=new Float32Array(1500*3);let seed=8492;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<1500;i++){const y=random()*2-1,a=random()*Math.PI*2,r=240+random()*80;starPositions.set([Math.cos(a)*Math.sqrt(1-y*y)*r,y*r,Math.sin(a)*Math.sqrt(1-y*y)*r],i*3);}
 // Soft native-code nebula backdrop, without post-processing or external assets.
 const cloud=document.createElement('canvas');cloud.width=cloud.height=512;const cc=cloud.getContext('2d')!;
 for(let i=0;i<80;i++){
  const x=45+detailRandom()*420,y=256+Math.sin(x*.012)*52+(detailRandom()-.5)*95,r=20+detailRandom()*85;
  const g=cc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%3?'#5c579638':'#9b4e8d30');g.addColorStop(.45,'#3b5f8c18');g.addColorStop(1,'#14223d00');cc.fillStyle=g;cc.fillRect(x-r,y-r,r*2,r*2);
 }
 const cloudTexture=new T.CanvasTexture(cloud);cloudTexture.colorSpace=T.SRGBColorSpace;
 for(const [x,y,z] of [[100,90,200],[-170,-70,-160],[180,-120,-130]]){const haze=new T.Sprite(new T.SpriteMaterial({map:cloudTexture,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));haze.position.set(x,y,z);haze.scale.set(260,160,1);scene.add(haze);}
 const planet=mesh(new T.SphereGeometry(24,28,18),material('#244263'));planet.position.set(105,-65,200);
 const sparkTexture=texture(64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,'#fff');g.addColorStop(.4,'#ffffff70');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,64,64);});
 const atmosphere=mesh(new T.SphereGeometry(24.6,32,20),new T.MeshBasicMaterial({color:'#3ba4ef',transparent:true,opacity:.1,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending}));atmosphere.position.copy(planet.position);
 const planetRing=mesh(new T.RingGeometry(30,46,96),new T.MeshBasicMaterial({color:'#797ea5',transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false}));planetRing.position.copy(planet.position);planetRing.rotation.set(1.1,.4,.3);
 const stars=new T.BufferGeometry();stars.setAttribute('position',new T.BufferAttribute(starPositions,3));scene.add(new T.Points(stars,new T.PointsMaterial({color:'#a7b3df',size:1.05,sizeAttenuation:true,map:sparkTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
 // Coherent vertex deformation avoids seams; shared cratered mineral maps add detail without per-frame rebuilding.
 const rockTexture=texture(512,c=>{
  c.fillStyle='#8c8a83';c.fillRect(0,0,512,512);
  for(let i=0;i<18000;i++){const value=65+Math.floor(detailRandom()*110);c.fillStyle=`rgba(${value},${value},${value},.32)`;c.fillRect(detailRandom()*512,detailRandom()*512,1+detailRandom()*4,1+detailRandom()*4);}
  for(let i=0;i<85;i++){const x=detailRandom()*512,y=detailRandom()*512,r=3+detailRandom()*19,g=c.createRadialGradient(x-r*.2,y-r*.2,1,x,y,r);g.addColorStop(0,'#21232c90');g.addColorStop(.65,'#35384870');g.addColorStop(.83,'#b1aa9f80');g.addColorStop(1,'#8c8a8300');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
 });rockTexture.colorSpace=T.SRGBColorSpace;
 const rockGeometries=[0,1,2].map(variant=>{const g=new T.IcosahedronGeometry(1,3),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.1*Math.sin(x*9+y*7+z*13+variant)+.035*Math.sin(x*31+y*23+z*19);p.setXYZ(i,x*f,y*f,z*f);}g.deleteAttribute('normal');const smooth=mergeVertices(g);smooth.computeVertexNormals();g.dispose();return smooth;});
 const rocks=Array.from({length:100},(_,i)=>mesh(rockGeometries[i%3],new T.MeshStandardMaterial({color:i%2?'#a29aae':'#b0b9c4',map:rockTexture,bumpMap:rockTexture,bumpScale:.12,roughness:.98,metalness:.08})));
 const enemyPool=Array.from({length:24},()=>{
  const group=new T.Group();scene.add(group);
  const body=mesh(new T.OctahedronGeometry(1.4,1),dark,group);body.scale.set(.8,.55,1.4);
  const core=mesh(new T.OctahedronGeometry(.6),pink,group);core.scale.set(1,.65,1);core.rotation.z=Math.PI/4;core.position.z=1.65;
  for(const side of [-1,1]){
   const shape=new T.Shape();shape.moveTo(side*.55,.2);shape.lineTo(side*2.8,-1.3);shape.lineTo(side*2.4,.65);shape.lineTo(side*.8,1.3);shape.closePath();
   const wing=mesh(new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.06,bevelSize:.08,bevelSegments:1,steps:1}),silver,group);wing.rotation.x=Math.PI/2;wing.position.y=.05;
   const tip=mesh(new T.BoxGeometry(.12,.15,1.3),pink,group);tip.position.set(side*2.3,0,-.3);tip.rotation.y=side*.3;
   const engine=mesh(new T.CylinderGeometry(.3,.4,1.5,8),dark,group);engine.rotation.x=Math.PI/2;engine.position.set(side*.9,-.15,-.6);
   const exhaust=mesh(new T.CylinderGeometry(.23,.18,.12,8),pink,group);exhaust.rotation.x=Math.PI/2;exhaust.position.set(side*.9,-.15,-1.4);
  }
  const ring=mesh(new T.TorusGeometry(.8,.065,5,20),pink,group);ring.scale.y=.7;ring.position.z=1.3;return group;
 });
 const arrivals=Array.from({length:24},()=>{
  const root=new T.Group();scene.add(root);
  const rimMaterial=new T.MeshBasicMaterial({color:'#e68aff',transparent:true,opacity:0,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  mesh(new T.TorusGeometry(3.2,.055,5,40),rimMaterial,root);
  const inner=mesh(new T.TorusGeometry(2.5,.025,4,36,Math.PI*1.6),rimMaterial,root);inner.rotation.z=.8;
  const flare=new T.Sprite(new T.SpriteMaterial({map:sparkTexture,color:'#b56eff',transparent:true,opacity:0,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));flare.scale.set(10,10,1);root.add(flare);
  return {root,rimMaterial,inner,flare};
 });
 const lasers=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:'white',toneMapped:false}),220);lasers.instanceMatrix.setUsage(T.DynamicDrawUsage);lasers.frustumCulled=false;scene.add(lasers);const dummy=new T.Object3D();
 const particlePositions=new Float32Array(180*3),particleColors=new Float32Array(180*3),particleGeometry=new T.BufferGeometry();particleGeometry.setAttribute('position',new T.BufferAttribute(particlePositions,3));particleGeometry.setAttribute('color',new T.BufferAttribute(particleColors,3));const particles=new T.Points(particleGeometry,new T.PointsMaterial({size:.7,vertexColors:true,toneMapped:false,map:sparkTexture,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));particles.frustumCulled=false;scene.add(particles);
 // Camera-space cockpit owns a clean depth buffer; never intersects world meshes.
 const cockpit=new T.Scene(),eye=new T.PerspectiveCamera(67,1,.05,12);cockpit.add(new T.HemisphereLight('#d8efff','#344664',2.8));const cockpitKey=new T.DirectionalLight('#bcecff',4);cockpitKey.position.set(-2,3,2);cockpit.add(cockpitKey);cockpit.add(new T.AmbientLight('#a3bed8',1.2));
 // Chamfered armor, recessed screens and floating mechanical assemblies instead of plain boxes.
 const graphite=material('#283b50'),titanium=material('#899fb3'),rubber=material('#111d2c'),amber=new T.MeshBasicMaterial({color:'#ffbe6b',toneMapped:false});
 function armor(w:number,h:number,d:number,m:T.Material,parent:T.Object3D,x:number,y:number,z:number){
  const c=Math.min(w,h)*.2,shape=new T.Shape();shape.moveTo(-w/2+c,-h/2);shape.lineTo(w/2-c,-h/2);shape.lineTo(w/2,-h/2+c);shape.lineTo(w/2,h/2-c);shape.lineTo(w/2-c,h/2);shape.lineTo(-w/2+c,h/2);shape.lineTo(-w/2,h/2-c);shape.lineTo(-w/2,-h/2+c);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:1,steps:1});g.translate(0,0,-d/2);const o=mesh(g,m,parent);o.position.set(x,y,z);return o;
 }
 function strut(a:T.Vector3,b:T.Vector3,r:number,m:T.Material,parent:T.Object3D){const o=mesh(new T.CylinderGeometry(r,r,a.distanceTo(b),8),m,parent);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());return o;}
 const dashboard=armor(1.62,.24,.42,graphite,cockpit,0,-.8,-1.12);dashboard.rotation.x=.18;
 armor(.64,.3,.065,titanium,cockpit,0,-.625,-1.17).rotation.x=-.22;
 const displayCanvas=document.createElement('canvas');displayCanvas.width=512;displayCanvas.height=240;const display=displayCanvas.getContext('2d')!,displayMap=new T.CanvasTexture(displayCanvas);displayMap.colorSpace=T.SRGBColorSpace;textures.push(displayMap);
 const screen=mesh(new T.PlaneGeometry(.58,.245),new T.MeshBasicMaterial({map:displayMap,toneMapped:false}),cockpit);screen.position.set(0,-.62,-1.124);screen.rotation.x=-.22;
 for(const side of [-1,1]){
  const fascia=armor(.36,.14,.08,dark,cockpit,side*.57,-.665,-.97);fascia.rotation.z=-side*.13;
  for(let i=0;i<4;i++){const key=armor(.037,.022,.018,i===3?amber:cyan,cockpit,side*(.43+i*.072),-.635,-.922);key.rotation.z=-side*.13;}
 }
 const recoilParts:T.Group[]=[];
 for(const side of [-1,1]){
  // Sills and gimbal cradle connect the weapons visibly to the cockpit tub.
  const sill=armor(.16,.18,1.8,graphite,cockpit,side*.96,-.73,-1.45);sill.rotation.z=side*.16;
  armor(.025,.025,1.55,cyan,cockpit,side*.89,-.63,-1.52);
  armor(.36,.3,.45,titanium,cockpit,side*.91,-.64,-1.42);
  const pivot=mesh(new T.CylinderGeometry(.13,.13,.42,16),rubber,cockpit);pivot.rotation.z=Math.PI/2;pivot.position.set(side*.91,-.5,-1.43);
  for(const z of [-1.25,-1.68])strut(new T.Vector3(side*.98,-.66,z),new T.Vector3(side*.83,-.4,z-.15),.025,silver,cockpit);
  const cannon=new T.Group();cockpit.add(cannon);recoilParts.push(cannon);
  armor(.27,.22,1.05,rubber,cannon,side*.85,-.44,-1.74);
  // Swept, layered armor runs down toward a hexagonal pulse emitter.
  const shell=armor(.29,.13,.68,titanium,cannon,side*.85,-.315,-1.63);shell.rotation.x=-.07;
  armor(.22,.06,.36,graphite,cannon,side*.85,-.27,-1.56);
  for(const edge of [-1,1]){
   const cheek=armor(.045,.15,.73,graphite,cannon,side*.85+edge*.15,-.43,-1.73);cheek.rotation.y=-edge*.055;
   armor(.014,.025,.5,cyan,cannon,side*.85+edge*.177,-.405,-1.77);
   for(let j=0;j<4;j++)armor(.018,.035,.065,rubber,cannon,side*.85+edge*.18,-.46,-1.55-j*.11);
  }
  for(let j=0;j<5;j++){
   const rib=armor(.28,.027,.035,silver,cannon,side*.85,-.298,-1.45-j*.11);rib.rotation.x=-.07;
  }
  const barrel=mesh(new T.CylinderGeometry(.073,.095,.64,10),graphite,cannon);barrel.rotation.x=Math.PI/2;barrel.position.set(side*.85,-.44,-2.14);
  for(let j=0;j<4;j++){
   const collar=mesh(new T.TorusGeometry(.09-j*.005,.016,5,10),j%2?cyan:titanium,cannon);collar.position.set(side*.85,-.44,-1.98-j*.115);
  }
  const muzzle=mesh(new T.CylinderGeometry(.11,.105,.15,6),titanium,cannon);muzzle.rotation.x=Math.PI/2;muzzle.position.set(side*.85,-.44,-2.47);
  const bore=mesh(new T.CircleGeometry(.078,12),rubber,cannon);bore.position.set(side*.85,-.44,-2.55);bore.rotation.y=Math.PI;
  // Cyan emitter face is an annulus: the actual muzzle stays dark, not a glowing solid disk.
  const emitter=mesh(new T.TorusGeometry(.079,.012,5,12),cyan,cannon);emitter.position.set(side*.85,-.44,-2.554);
  const cable=new T.CatmullRomCurve3([new T.Vector3(side*.97,-.6,-1.12),new T.Vector3(side*1.07,-.49,-1.43),new T.Vector3(side*1.02,-.52,-1.81)]);mesh(new T.TubeGeometry(cable,12,.022,6,false),rubber,cockpit);
  // Wrist cuffs and articulated gloves wrap independent thumb-trigger joysticks.
  const forearm=mesh(new T.CapsuleGeometry(.085,.35,4,8),graphite,cockpit);forearm.position.set(side*.6,-.72,-.73);forearm.rotation.set(.65,0,-side*.35);
  const cuff=mesh(new T.TorusGeometry(.09,.018,5,12),cyan,cockpit);cuff.position.set(side*.55,-.58,-.88);cuff.rotation.x=1.05;
  const base=mesh(new T.CylinderGeometry(.13,.16,.08,16),titanium,cockpit);base.position.set(side*.46,-.62,-.91);
  const boot=mesh(new T.CylinderGeometry(.07,.1,.1,12),rubber,cockpit);boot.position.set(side*.46,-.55,-.91);
  const grip=armor(.085,.17,.08,rubber,cockpit,side*.46,-.46,-.91);grip.rotation.z=side*.12;
  const trigger=mesh(new T.SphereGeometry(.023,8,6),amber,cockpit);trigger.position.set(side*.46,-.365,-.91);
  const glove=mesh(new T.SphereGeometry(.105,12,8),rubber,cockpit);glove.scale.set(.85,1.1,1.3);glove.position.set(side*.53,-.5,-.93);
  for(let j=0;j<4;j++){const finger=mesh(new T.CapsuleGeometry(.025,.065,3,6),rubber,cockpit);finger.position.set(side*.475,-.45-j*.028,-.97);finger.rotation.z=Math.PI/2;armor(.018,.016,.045,titanium,cockpit,side*.54,-.437-j*.026,-.843);}
  armor(.07,.025,.075,titanium,cockpit,side*.55,-.425,-.94);
 }
 // Bake static pieces per material. Detail should not mean hundreds of extra draw calls on mobile.
 function bake(root:T.Object3D,skip=new Set<T.Object3D>()){
  root.updateMatrixWorld(true);const inverse=root.matrixWorld.clone().invert(),batches=new Map<T.Material,{objects:T.Mesh[];geometry:T.BufferGeometry[]}>();
  function collect(parent:T.Object3D){for(const o of [...parent.children]){if(skip.has(o))continue;if(o instanceof T.Mesh&&!Array.isArray(o.material)){let batch=batches.get(o.material);if(!batch){batch={objects:[],geometry:[]};batches.set(o.material,batch);}batch.objects.push(o);let g=o.geometry.clone();if(g.index){const expanded=g.toNonIndexed();g.dispose();g=expanded;}batch.geometry.push(g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));}else collect(o);}}collect(root);
  const originals=new Set<T.BufferGeometry>();for(const [m,batch] of batches){const merged=mergeGeometries(batch.geometry);if(merged){for(const o of batch.objects){originals.add(o.geometry);o.removeFromParent();}mesh(merged,m,root);}for(const g of batch.geometry)g.dispose();}for(const g of originals)g.dispose();
 }
 for(const part of recoilParts)bake(part);bake(cockpit,new Set(recoilParts));
 let displayState='';
 function instruments(s:InvadersRun){
  const values=[stationHealth(s),s.shield*2,s.hull],key=values.map(Math.ceil).join(':')+':'+s.wave;if(key===displayState)return;displayState=key;
  display.fillStyle='#061522';display.fillRect(0,0,512,240);display.strokeStyle='#20566c';display.lineWidth=2;for(let x=0;x<512;x+=32){display.beginPath();display.moveTo(x,0);display.lineTo(x,240);display.stroke();}for(let y=0;y<240;y+=30){display.beginPath();display.moveTo(0,y);display.lineTo(512,y);display.stroke();}
  for(let i=0;i<3;i++){const x=86+i*170,value=values[i];display.strokeStyle=display.fillStyle=value<30?'#ff8b89':'#88f4ff';display.lineWidth=5;
   display.beginPath();if(i===0){display.arc(x,64,23,0,Math.PI*2);display.ellipse(x,64,9,23,0,0,Math.PI*2);}else if(i===1){display.moveTo(x-22,43);display.lineTo(x+22,43);display.lineTo(x+18,75);display.lineTo(x,91);display.lineTo(x-18,75);display.closePath();}else {display.moveTo(x-25,84);display.lineTo(x-14,51);display.lineTo(x+14,51);display.lineTo(x+25,84);display.closePath();display.moveTo(x,51);display.lineTo(x,29);}display.stroke();
   display.font='600 37px monospace';display.textAlign='center';display.fillText(Math.ceil(value)+'%',x,148);display.fillRect(x-57,180,114*value/100,7);display.strokeStyle='#489bad';display.strokeRect(x-57,180,114,7);
  }displayMap.needsUpdate=true;
 }
 let last:InvadersRun|undefined;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(s:InvadersRun){last=s;
  const normal=reduced.matches&&s.phase==='transit'?s.target:s.n,b=basis(normal),p=mul(normal,ORBIT_RADIUS);
  let direction=aimDirection(normal,s.yaw,s.pitch);
  if(s.phase==='ready'){direction={x:normal.x*-.8-b.up.x*.6,y:normal.y*-.8-b.up.y*.6,z:normal.z*-.8-b.up.z*.6};}
  camera.position.copy(tv(p));const d=tv(direction).normalize();camera.up.copy(tv(b.right).cross(d).normalize());camera.lookAt(camera.position.clone().add(d));
  if(s.phase==='transit'&&!reduced.matches)camera.quaternion.copy(orbitRotation(s));
  // Small mechanical recoil, not camera shake. No animation for reduced-motion users.
  for(let i=0;i<recoilParts.length;i++)recoilParts[i].position.z=!reduced.matches&&s.phase==='combat'&&(s.shotCount+1)%2===i?Math.max(0,s.cooldown-.08)*.7:0;
  for(let i=0;i<rocks.length;i++){const rock=s.rocks[i],o=rocks[i];o.visible=rock.hp>0;o.position.copy(tv(rock.p));o.scale.setScalar(rock.r);o.rotation.set(rock.spin,rock.spin*.3,rock.spin*.7);const m=o.material as T.MeshStandardMaterial;m.emissive.set(rock.hp<40?'#842922':'#000000');m.emissiveIntensity=.25;}
  for(let i=0;i<enemyPool.length;i++){
   const e=s.enemies[i],o=enemyPool[i],portal=arrivals[i],progress=e?enemyArrival(s,e):1;
   o.visible=!!e&&progress>(reduced.matches?.74:.04);portal.root.visible=!!e&&progress<1&&!reduced.matches;
   if(e){o.position.copy(tv(e.p));o.lookAt(camera.position);o.scale.setScalar((e.heavy?1.5:1)*(reduced.matches?1:.08+.92*ease(progress)));o.rotateZ(Math.sin(s.time+e.id)*.15);
    portal.root.position.copy(o.position);portal.root.quaternion.copy(camera.quaternion);portal.root.scale.setScalar((e.heavy?1.4:1)*(1.3-.45*progress));portal.rimMaterial.opacity=Math.sin(progress*Math.PI)*.8;portal.flare.material.opacity=Math.sin(progress*Math.PI)*.32;portal.inner.rotation.z=progress*2.5;
   }
  }
  instruments(s);city.draw(s,reduced.matches);
  const col=new T.Color();lasers.count=Math.min(220,s.shots.length);
  for(let i=0;i<lasers.count;i++){const shot=s.shots[i];dummy.position.copy(tv(shot.p));dummy.lookAt(tv(shot.p).add(tv(shot.d)));dummy.scale.set(shot.friendly?.17:.28,shot.friendly?.17:.28,shot.friendly?1.8:.65);dummy.updateMatrix();lasers.setMatrixAt(i,dummy.matrix);lasers.setColorAt(i,col.set(shot.friendly?(shot.support?'#a2ffc3':'#6cffff'):'#ff538e'));}lasers.instanceMatrix.needsUpdate=true;if(lasers.instanceColor)lasers.instanceColor.needsUpdate=true;
  const visible=reduced.matches?Math.min(16,s.sparks.length):s.sparks.length;particleGeometry.setDrawRange(0,visible);
  for(let i=0;i<visible;i++){const a=s.sparks[i];particlePositions.set([a.p.x,a.p.y,a.p.z],i*3);col.set(a.friendly?'#58ecff':'#ff9b4b');particleColors.set([col.r,col.g,col.b],i*3);}particleGeometry.attributes.position.needsUpdate=true;particleGeometry.attributes.color.needsUpdate=true;
  for(let i=0;i<breaches.length;i++){const health=s.station[i];breaches[i].visible=health<99;breaches[i].scale.setScalar(.3+(100-health)/100);}
  (station.material as T.MeshStandardMaterial).color.set(stationHealth(s)<30?'#a29bac':'#ffffff');
  renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(cockpit,eye);
 }
 function resize(){const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=eye.aspect=w/h;cockpit.scale.x=Math.min(1,camera.aspect/1.2);camera.updateProjectionMatrix();eye.updateProjectionMatrix();if(last)draw(last);}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 return {renderer,draw,dispose(){observer.disconnect();renderer.setAnimationLoop(null);const geoms=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();for(const root of [scene,cockpit])root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Sprite)mats.add(o.material);if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.LineSegments){geoms.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});for(const g of geoms)g.dispose();for(const m of mats)m.dispose();cloudTexture.dispose();for(const t of textures)t.dispose();renderer.dispose();}};
}
