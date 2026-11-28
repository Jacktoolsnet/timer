import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createRace,stepRace,roadAt,emptyControls,FIXED_STEP,type Controls} from '../lib/race-engine';
import {copy} from '../lib/copy';

type Labels=ReturnType<typeof copy>;
const shell=document.querySelector<HTMLElement>('#race-shell')!;
const stage=document.querySelector<HTMLElement>('#race-stage')!;
const canvas=document.querySelector<HTMLCanvasElement>('#race-canvas')!;
const t=JSON.parse(shell.dataset.copy!) as Labels;
const overlay=document.querySelector<HTMLElement>('#race-overlay')!;
const title=document.querySelector<HTMLElement>('#race-overlay-title')!;
const body=document.querySelector<HTMLElement>('#race-overlay-body')!;
const start=document.querySelector<HTMLButtonElement>('#race-start')!;
const pause=document.querySelector<HTMLButtonElement>('#race-pause')!;
const restart=document.querySelector<HTMLButtonElement>('#race-restart')!;
const fullscreen=document.querySelector<HTMLButtonElement>('#race-fullscreen')!;
const feedback=document.querySelector<HTMLElement>('#race-feedback')!;
const speed=document.querySelector<HTMLElement>('#race-speed')!;
const distance=document.querySelector<HTMLElement>('#race-distance')!;
const overtakes=document.querySelector<HTMLElement>('#race-overtakes')!;
const status=document.querySelector<HTMLElement>('#race-status')!;
let race=createRace();
let running=false,started=false,failed=false;
const keyboard=emptyControls();
const pointers=new Map<number,keyof Controls>();
function clearInput(){Object.assign(keyboard,emptyControls());pointers.clear();syncTouches();}
function syncTouches(){document.querySelectorAll<HTMLButtonElement>('[data-drive]').forEach(button=>button.setAttribute('aria-pressed',String([...pointers.values()].includes(button.dataset.drive as keyof Controls))));}
const controls=():Controls=>{const result={...keyboard};for(const key of pointers.values())result[key]=true;return result;};
function showOverlay(){overlay.hidden=false;start.textContent=(started?t.resume:t.start)+' →';title.textContent=started?t.paused:t.ready;body.textContent=started?t.pausedBody:t.readyBody;}
let renderFrame:()=>void=()=>{};
function setRunning(next:boolean,focusButton=false){
 if(failed)return;
 running=next;clearInput();shell.dataset.state=next?'running':started?'paused':'ready';
 pause.textContent=next?t.pause:t.resume;
 if(next){started=true;overlay.hidden=true;stage.focus({preventScroll:true});status.textContent=t.start;}
 else {showOverlay();if(focusButton)start.focus({preventScroll:true});status.textContent=t.paused;}
 renderFrame();
}
function fatal(message:string){failed=true;running=false;clearInput();shell.dataset.state='error';overlay.hidden=false;title.textContent='Neon Apex';body.textContent=message;start.disabled=true;pause.disabled=true;restart.disabled=true;status.textContent=message;}
start.addEventListener('click',()=>setRunning(true));
pause.addEventListener('click',()=>setRunning(!running,true));
restart.addEventListener('click',()=>{race=createRace();setRunning(true);});
fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement===shell)await document.exitFullscreen();else if(shell.requestFullscreen)await shell.requestFullscreen();else status.textContent=t.fullscreenError;}catch{status.textContent=t.fullscreenError;}});
document.addEventListener('fullscreenchange',()=>{fullscreen.textContent=document.fullscreenElement===shell?t.exitFullscreen:t.fullscreen;});
const keyMap:Record<string,keyof Controls>={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
document.addEventListener('keydown',event=>{
 const target=event.target as HTMLElement;
 if(target.matches('input,textarea,select')||target.isContentEditable)return;
 if(event.code==='Escape'&&running){event.preventDefault();setRunning(false,true);return;}
 if(!shell.contains(document.activeElement))return;
 if(event.code==='KeyP'&&!event.repeat){event.preventDefault();setRunning(!running,!running);return;}
 const key=keyMap[event.code];if(!key||!running)return;event.preventDefault();keyboard[key]=true;
});
document.addEventListener('keyup',event=>{const key=keyMap[event.code];if(key)keyboard[key]=false;});
window.addEventListener('blur',()=>{if(running)setRunning(false);else clearInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)setRunning(false);});
// Do not trap keyboard navigation. Moving to menus/links pauses immediately.
shell.addEventListener('focusout',event=>{if(running&&event.relatedTarget instanceof Node&&!shell.contains(event.relatedTarget))setRunning(false);});
document.querySelectorAll<HTMLButtonElement>('[data-drive]').forEach(button=>{
 button.setAttribute('aria-pressed','false');
 button.addEventListener('pointerdown',event=>{if(!running)return;event.preventDefault();button.setPointerCapture(event.pointerId);pointers.set(event.pointerId,button.dataset.drive as keyof Controls);syncTouches();});
 const release=(event:PointerEvent)=>{pointers.delete(event.pointerId);syncTouches();};
 button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
 button.addEventListener('contextmenu',event=>event.preventDefault());
});
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fatal(t.lost);});

try{init();}catch(error){console.error('Neon Apex renderer:',error);fatal(t.error);}
function init(){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#070b1e');scene.fog=new THREE.FogExp2('#10132e',.0028);
 const camera=new THREE.PerspectiveCamera(70,16/9,.08,1600);scene.add(camera);
 scene.add(new THREE.HemisphereLight('#88baff','#151126',2));
 const light=new THREE.DirectionalLight('#bfcaff',2.5);light.position.set(-20,60,20);scene.add(light);
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
 const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.55,.35,1.05);composer.addPass(bloom);composer.addPass(new OutputPass());
 const cyan=new THREE.MeshBasicMaterial({color:new THREE.Color('#22d9f5').multiplyScalar(2.0)});
 const pink=new THREE.MeshBasicMaterial({color:new THREE.Color('#f527b2').multiplyScalar(1.65)});
 const white=new THREE.MeshBasicMaterial({color:'#8faecb'});
 const asphalt=new THREE.MeshStandardMaterial({color:'#151b32',roughness:.55,metalness:.25,side:THREE.DoubleSide});
 const dark=new THREE.MeshStandardMaterial({color:'#121b2c',roughness:.48,metalness:.7});
 const rubber=new THREE.MeshStandardMaterial({color:'#080b13',roughness:.92});
 const silver=new THREE.MeshStandardMaterial({color:'#62748c',roughness:.32,metalness:.7});
 const boxGeometry=new THREE.BoxGeometry(1,1,1);
 function box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,material:THREE.Material){const m=new THREE.Mesh(boxGeometry,material);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;}
 function bar(parent:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,material:THREE.Material){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),6),material);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());parent.add(m);return m;}
 function tire(parent:THREE.Object3D,x:number,y:number,z:number,r:number,w:number){
  const group=new THREE.Group();group.position.set(x,y,z);parent.add(group);
  const tread=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,24),rubber);tread.rotation.z=Math.PI/2;group.add(tread);
  for(const side of [-1,1]){const ring=new THREE.Mesh(new THREE.TorusGeometry(r*.74,.025,6,24),cyan);ring.rotation.y=Math.PI/2;ring.position.x=side*(w/2+.005);group.add(ring);const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*.45,r*.45,.02,12),silver);hub.rotation.z=Math.PI/2;hub.position.x=side*w/2;group.add(hub);}
  // A small tread marker makes rotation visible without a flickering texture.
  const mark=box(group,w*.9,.012,.04,0,r+.005,0,silver);
  mark.material=silver;return group;
 }
 // Cockpit is a real 3D camera-space model, leaving most of the frame for the road.
 const cockpit=new THREE.Group();camera.add(cockpit);
 const wheels=[tire(cockpit,-.98,-.63,-1.65,.43,.3),tire(cockpit,.98,-.63,-1.65,.43,.3)];
 const nose=box(cockpit,.44,.22,1.5,0,-.78,-1.75,silver);nose.rotation.x=-.08;
 box(cockpit,.035,.025,1.5,0,-.65,-1.75,pink);
 for(const side of [-1,1]){
  const sidepod=box(cockpit,.25,.36,1.28,side*.59,-.84,-.95,dark);sidepod.rotation.z=side*.12;
  box(cockpit,.025,.025,1.25,side*.69,-.64,-.95,pink);
  for(const z of [-1.5,-1.9])bar(cockpit,new THREE.Vector3(side*.2,-.75,-1),new THREE.Vector3(side*.96,-.64,z),.022,silver);
  bar(cockpit,new THREE.Vector3(side*.5,-.62,-.5),new THREE.Vector3(side*.71,-.32,-1.18),.028,dark);
  box(cockpit,.24,.14,.06,side*.95,-.54,-1.03,dark);box(cockpit,.2,.1,.01,side*.95,-.54,-.99,silver);
 }
 const steering=new THREE.Group();steering.position.set(0,-.62,-.86);cockpit.add(steering);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.28,.045,8,32,Math.PI*1.6),dark);rim.rotation.z=-Math.PI*.3;rim.scale.y=.64;steering.add(rim);
 box(steering,.42,.16,.06,0,0,0,dark);box(steering,.2,.075,.009,0,.01,.036,cyan);
 for(const side of [-1,1]){box(steering,.07,.015,.012,side*.15,.055,.039,pink);}
 const led=box(cockpit,.3,.015,.025,0,-.39,-.87,pink);led.material=pink;
 // A segmented surface follows an analytic endless road. No growing scene or geometry list.
 const count=140,segment=8;
 const vertices=new Float32Array(count*18);
 const roadGeometry=new THREE.BufferGeometry();roadGeometry.setAttribute('position',new THREE.BufferAttribute(vertices,3).setUsage(THREE.DynamicDrawUsage));
 const normals=new Float32Array(count*18);for(let i=1;i<normals.length;i+=3)normals[i]=1;roadGeometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));
 const road=new THREE.Mesh(roadGeometry,asphalt);road.frustumCulled=false;scene.add(road);
 const instanced=(material:THREE.Material,n:number)=>{const m=new THREE.InstancedMesh(boxGeometry,material,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;scene.add(m);return m;};
 const leftRail=instanced(cyan,count),rightRail=instanced(cyan,count),leftCurb=instanced(pink,count),rightCurb=instanced(pink,count),railBodies=instanced(dark,count*2),posts=instanced(cyan,count*2),lanes=instanced(white,count*2);
 const dummy=new THREE.Object3D();
 function instance(mesh:THREE.InstancedMesh,index:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0){dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,0);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);}
 function updateRoad(){
  const base=Math.floor(race.distance/segment)*segment-16;
  for(let i=0;i<count;i++){
   const s=base+i*segment;const a=roadAt(s),b=roadAt(s+segment);const z=s-race.distance;
   const points=[a.x-10,a.y,z,a.x+10,a.y,z,b.x-10,b.y,z+segment,a.x+10,a.y,z,b.x+10,b.y,z+segment,b.x-10,b.y,z+segment];
   vertices.set(points,i*18);
   const x=(a.x+b.x)/2,y=(a.y+b.y)/2,yaw=Math.atan2(b.x-a.x,segment),pitch=-Math.atan2(b.y-a.y,Math.hypot(segment,b.x-a.x)),length=Math.hypot(segment,b.x-a.x,b.y-a.y)+.12;
   instance(leftRail,i,x-10.25,y+.65,z+4,.13,.09,length,yaw,pitch);instance(rightRail,i,x+10.25,y+.65,z+4,.13,.09,length,yaw,pitch);
   instance(leftCurb,i,x-9.7,y+.015,z+4,.3,.03,length,yaw,pitch);instance(rightCurb,i,x+9.7,y+.015,z+4,.3,.03,length,yaw,pitch);
   for(const side of [-1,1]){const index=i*2+(side===1?1:0);instance(railBodies,index,x+side*10.3,y+.35,z+4,.18,.55,length,yaw,pitch);instance(posts,index,a.x+side*10.25,a.y+.7,z,.13,.6,.13);}
   for(let lane=0;lane<2;lane++)instance(lanes,i*2+lane,x+(lane===0?-3.33:3.33),y+.025,z+4,.08,.02,Math.floor(s/segment)%2===0?3.8:.001,yaw,pitch);
  }
  roadGeometry.attributes.position.needsUpdate=true;
  for(const mesh of [leftRail,rightRail,leftCurb,rightCurb,railBodies,posts,lanes])mesh.instanceMatrix.needsUpdate=true;
 }
 // Sparse, inexpensive horizon geometry. Emissive lines supply the visual identity.
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),new THREE.MeshBasicMaterial({color:'#0b1021'}));floor.rotation.x=-Math.PI/2;floor.position.y=-10;scene.add(floor);
 const grid=new THREE.GridHelper(2200,110,'#532469','#1a203a');grid.position.set(0,-9.8,600);scene.add(grid);
 const mountains=new THREE.Group();scene.add(mountains);
 for(let i=0;i<18;i++){
  const geo=new THREE.ConeGeometry(45+(i%4)*20,25+(i%5)*12,4,3,true);
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:i%2?'#224969':'#4b2460',wireframe:true}));mesh.position.set((i%2?1:-1)*(110+(i%6)*55),10,150+Math.floor(i/2)*110);mesh.rotation.y=i*.7;mountains.add(mesh);
 }
 const city=new THREE.Group();scene.add(city);
 for(let i=0;i<34;i++){
  const h=18+(i*17%75),w=6+(i*7%16);const building=box(city,w,h,w,(i%2?1:-1)*(100+(i*31%210)),h/2-8,550+(i*73%500),dark);
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(boxGeometry),new THREE.LineBasicMaterial({color:i%3?'#196886':'#872b8b'}));edges.scale.copy(building.scale);edges.position.copy(building.position);city.add(edges);
 }
 const sun=new THREE.Group();sun.position.set(-150,155,1040);scene.add(sun);
 for(let i=0;i<12;i++){const y=-48+i*8,half=Math.sqrt(Math.max(0,58*58-y*y));box(sun,half*2,6.4,.5,0,y,0,new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(.84+i*.006,.95,.42+i*.012).multiplyScalar(1.3)}));}
 const starsData=new Float32Array(360*3);let seed=7;for(let i=0;i<starsData.length;i+=3){seed=(seed*16807)%2147483647;starsData[i]=(seed/2147483647-.5)*2200;seed=(seed*16807)%2147483647;starsData[i+1]=80+seed/2147483647*500;seed=(seed*16807)%2147483647;starsData[i+2]=100+seed/2147483647*1300;}
 const starsGeo=new THREE.BufferGeometry();starsGeo.setAttribute('position',new THREE.BufferAttribute(starsData,3));scene.add(new THREE.Points(starsGeo,new THREE.PointsMaterial({color:'#8e9acb',size:1.15,sizeAttenuation:true})));
 function trafficModel(index:number){
  const g=new THREE.Group();const paint=new THREE.MeshStandardMaterial({color:index%2?'#165370':'#63214b',metalness:.6,roughness:.4});const accent=index%2?cyan:pink;
  box(g,1.1,.42,3,0,.6,0,paint);box(g,.52,.35,1,0,.83,.1,dark);box(g,.48,.2,1.2,0,.47,1.9,paint);
  box(g,2.3,.12,.5,0,1.05,-1.4,paint);box(g,2.15,.1,.42,0,.3,1.8,paint);
  for(const side of [-1,1]){tire(g,side*1,.43,1.1,.43,.4);tire(g,side*1,.43,-1.1,.45,.45);box(g,.08,.04,2.5,side*.51,.83,0,accent);bar(g,new THREE.Vector3(side*.4,.5,0),new THREE.Vector3(side*1,.43,1.1),.03,silver);}
  box(g,.24,.15,.04,0,.55,-1.53,pink);box(g,2.2,.025,.08,0,1.12,-1.55,accent);scene.add(g);return g;
 }
 const traffic=race.traffic.map((_,i)=>trafficModel(i));
 const aim=new THREE.Vector3();const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let hudTime=0;
 function draw(){
  updateRoad();
  const here=roadAt(race.distance),ahead=roadAt(race.distance+45);
  camera.position.set(here.x+race.offset,here.y+1.45,0);aim.set(ahead.x+race.offset*.8,ahead.y+1.45,45);camera.lookAt(aim);
  if(!reducedMotion&&running)camera.rotateZ((Number(controls().left)-Number(controls().right))*.009*race.speed/80);
  cockpit.rotation.z=(Number(controls().left)-Number(controls().right))*.018;
  steering.rotation.z=(Number(controls().left)-Number(controls().right))*.25;
  for(const wheel of wheels){wheel.rotation.x=race.distance/.43;wheel.rotation.y=(Number(controls().left)-Number(controls().right))*.14;}
  race.traffic.forEach((car,i)=>{const p=roadAt(car.distance),p2=roadAt(car.distance+2),m=traffic[i];const z=car.distance-race.distance;m.visible=z> -12&&z<1100;m.position.set(p.x+car.offset,p.y,z);m.rotation.set(-Math.atan2(p2.y-p.y,2),Math.atan2(p2.x-p.x,2),0);});
  composer.render();
  speed.textContent=String(Math.round(race.speed*3.6));distance.textContent=(race.distance/1000).toFixed(2)+' km';overtakes.textContent=String(race.overtakes);
  const text=race.feedback==='hit'?t.hit:race.feedback==='offroad'?t.offroad:'';if(feedback.textContent!==text)feedback.textContent=text;
  // Debuggable state on the element also makes browser integration tests independent of rendering pixels.
  hudTime+=FIXED_STEP;if(hudTime>.1){shell.dataset.distance=String(race.distance);shell.dataset.offset=String(race.offset);hudTime=0;}
 }
 renderFrame=draw;
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h);if(!running&&!failed)draw();}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 start.disabled=false;pause.disabled=false;restart.disabled=false;shell.dataset.state='ready';showOverlay();
 let previous=0,accumulator=0;
 renderer.setAnimationLoop((now:number)=>{
  const dt=previous?Math.min((now-previous)/1000,.1):0;previous=now;
  if(!running||failed){accumulator=0;return;}
  accumulator+=dt;const input=controls();while(accumulator>=FIXED_STEP){stepRace(race,input,FIXED_STEP);accumulator-=FIXED_STEP;}
  draw();
 });
 window.addEventListener('pagehide',()=>{renderer.setAnimationLoop(null);observer.disconnect();clearInput();const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();scene.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points){geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());bloom.dispose();composer.dispose();renderer.dispose();},{once:true});
 // A back-forward cache restoration reinitializes resources rather than reusing a disposed renderer.
 window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
}
