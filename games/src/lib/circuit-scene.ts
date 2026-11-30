import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {circuitPoint,circuitFrame,circuitIdealOffset,circuitTargetSpeed,CIRCUIT_LENGTH} from './circuit-course';
import {type CircuitRun} from './circuit-run';
import {createCarWorkshop} from './race-car';
import {asphaltTexture} from './race-environment';
import {createRaceMirrors} from './race-mirrors';
import {createRace} from './race-engine';
/** Full closed world, not an endless road wrapped/reset at a lap boundary. */
export function createCircuitScene(canvas:HTMLCanvasElement,stage:HTMLElement){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#070b20');scene.fog=new THREE.FogExp2('#181b38',.0014);
 const camera=new THREE.PerspectiveCamera(70,16/9,.08,1800),cockpitScene=new THREE.Scene();cockpitScene.add(camera);
 const light=new THREE.DirectionalLight('#ffcee9',3.1);light.position.set(-20,100,20);
 for(const root of [scene,cockpitScene]){root.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));root.add(light.clone());}
 const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(scene,camera));const pass=new RenderPass(cockpitScene,camera);pass.clear=false;pass.clearDepth=true;composer.addPass(pass);
 const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.35,.25,.85);composer.addPass(bloom);composer.addPass(new OutputPass());
 const workshop=createCarWorkshop(),driver=workshop.cockpit();camera.add(driver.group);
 const fill=new THREE.PointLight('#9abaff',1.2,5,1);fill.position.set(0,.35,-.35);camera.add(fill);
 const opponents=Array.from({length:7},(_,i)=>{const model=workshop.traffic(i);scene.add(model);return model;});
 const material=(color:string)=>new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide});
 const cyan=material('#42dfef'),magenta=material('#ef36b5'),metal=new THREE.MeshStandardMaterial({color:'#526984',metalness:.65,roughness:.37,side:THREE.DoubleSide});
 const asphalt=new THREE.MeshStandardMaterial({color:'#9ba7c7',map:asphaltTexture(),roughness:.55,metalness:.3,side:THREE.DoubleSide});
 const count=Math.ceil(CIRCUIT_LENGTH/3),step=CIRCUIT_LENGTH/count;
 function strip(name:string,left:number,right:number,y:number,mat:THREE.Material,colors=false){
  const positions:number[]=[],uv:number[]=[],rgb:number[]=[];
  const color=new THREE.Color();
  for(let i=0;i<count;i++){
   const a=i*step,b=(i+1)*step,p=[circuitPoint(a,left,y),circuitPoint(b,left,y),circuitPoint(a,right,y),circuitPoint(a,right,y),circuitPoint(b,left,y),circuitPoint(b,right,y)];
   for(const q of p)positions.push(-q.x,q.y,q.z);
   uv.push(0,a/8,0,b/8,4,a/8,4,a/8,0,b/8,4,b/8);
   if(colors){color.set(i%2?'#bfcbd9':'#dd3149');for(let k=0;k<6;k++)rgb.push(color.r,color.g,color.b);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(colors)geometry.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,mat);mesh.name=name;scene.add(mesh);return mesh;
 }
 strip('circuit-asphalt',-10,10,0,asphalt);
 for(const side of [-1,1]){
  strip('circuit-red-white-kerb',side*9.05,side*10.15,.035,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,side:THREE.DoubleSide}),true);
  strip('circuit-edge-light',side*8.94,side*9.03,.045,cyan);
  strip('circuit-barrier-top',side*10.1,side*10.65,.9,metal);
  strip('circuit-cap-light',side*10.1,side*10.22,.915,cyan);
  // Vertical solid barrier follows the same frame and width as collision limits.
  const positions:number[]=[];
  for(let i=0;i<count;i++){
   const a=circuitPoint(i*step,side*10.1),b=circuitPoint((i+1)*step,side*10.1);
   for(const p of [[-a.x,.05,a.z],[-b.x,.05,b.z],[-a.x,.9,a.z],[-a.x,.9,a.z],[-b.x,.05,b.z],[-b.x,.9,b.z]])positions.push(...p);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();scene.add(new THREE.Mesh(geometry,metal));
 }
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
 function instances(name:string,n:number,mat:THREE.Material,build:(i:number)=>{x:number;y:number;z:number;w:number;h:number;d:number;heading?:number}){
  const mesh=new THREE.InstancedMesh(cube,mat,n);mesh.name=name;
  for(let i=0;i<n;i++){const p=build(i);dummy.position.set(-p.x,p.y,p.z);dummy.rotation.set(0,-(p.heading??0),0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}scene.add(mesh);return mesh;
 }
 const bollards=Math.ceil(CIRCUIT_LENGTH/24)*2;
 instances('circuit-bollard',bollards,metal,i=>({...circuitPoint(Math.floor(i/2)*24,i%2?10.4:-10.4),y:1.2,w:.22,h:.7,d:.22}));
 instances('circuit-bollard-light',bollards,cyan,i=>({...circuitPoint(Math.floor(i/2)*24,i%2?10.4:-10.4),y:1.55,w:.16,h:.48,d:.16}));
 // Actual start grid: two columns, four staggered rows, same physical coordinates.
 instances('circuit-grid',16,material('#94cbd4'),i=>{const slot=Math.floor(i/2),p=circuitPoint(-Math.floor(slot/2)*11-(slot%2)*2,(slot%2?3:-3)+(i%2?1.6:-1.6),.055);return {...p,w:.12,h:.02,d:5,heading:circuitFrame(-Math.floor(slot/2)*11-(slot%2)*2).heading};});
 const start=circuitFrame(0),gate=new THREE.Group();gate.name='circuit-start-finish';gate.position.set(-start.x,0,start.z);gate.rotation.y=-start.heading;
 for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.7,7,.8),metal);pillar.position.set(side*11,3.5,0);gate.add(pillar);const neon=new THREE.Mesh(new THREE.BoxGeometry(.18,6,.85),cyan);neon.position.set(side*10.58,3.4,0);gate.add(neon);}
 const bar=new THREE.Mesh(new THREE.BoxGeometry(22.7,.7,.9),magenta);bar.position.y=7;gate.add(bar);
 for(let i=0;i<20;i++)for(let j=0;j<2;j++){const tile=new THREE.Mesh(new THREE.BoxGeometry(1,.02,1),material((i+j)%2?'#8296ac':'#10152b'));tile.position.set(i-9.5,.065,j-.5);gate.add(tile);}scene.add(gate);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(4500,4500),new THREE.MeshBasicMaterial({color:'#0b1326'}));ground.rotation.x=-Math.PI/2;ground.position.y=-.15;scene.add(ground);
 const hash=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
 // Buildings flank the opening straight, never any of the nearby return legs.
 const roadside=Array.from({length:Math.ceil(CIRCUIT_LENGTH/15)},(_,i)=>circuitPoint(i*15));
 const buildings=Array.from({length:100},(_,i)=>{
  const side=i%2?1:-1;let x=-180+side*(40+hash(i)*145);const z=-400+hash(i+200)*650;
  const h=15+hash(i+400)*85,w=9+hash(i+300)*15;
  if(roadside.some(p=>Math.hypot(x-p.x,z-p.z)<35))x=side*720;
  return {x,y:h/2,z,w,h,d:12};
 });
 instances('circuit-city',100,new THREE.MeshStandardMaterial({color:'#161e3b',metalness:.4,roughness:.6}),i=>buildings[i]);
 instances('circuit-city-neon',100,magenta,i=>({...buildings[i],y:buildings[i].h,h:.2}));
 instances('circuit-city-vertical-neon',400,cyan,i=>{const p=buildings[Math.floor(i/4)],corner=i%4;return {x:p.x+(corner%2?1:-1)*p.w/2,y:p.h/2,z:p.z+(corner<2?1:-1)*6,w:.12,h:p.h,d:.12};});
 instances('circuit-city-windows',600,material('#427d9a'),i=>{const p=buildings[Math.floor(i/6)];return {x:p.x,y:p.h*(i%6+1)/7,z:p.z+6.05,w:p.w*.7,h:.4,d:.1};});
 const peaks=new THREE.Group();scene.add(peaks);
 for(let i=0;i<30;i++){
  const angle=i/30*Math.PI*2,radius=1150,h=80+hash(i)*170,g=new THREE.ConeGeometry(140+hash(i+10)*100,h,5,3),mountain=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#10182d'}));mountain.position.set(Math.sin(angle)*radius,h/2-5,Math.cos(angle)*radius);peaks.add(mountain);
  const wire=new THREE.LineSegments(new THREE.WireframeGeometry(g),new THREE.LineBasicMaterial({color:i%2?'#00a8c1':'#9226ab',transparent:true,opacity:.65}));wire.position.copy(mountain.position);peaks.add(wire);
 }
 const stars=new Float32Array(600*3);for(let i=0;i<600;i++){const a=hash(i)*Math.PI*2,r=850+hash(i+1000)*500;stars.set([Math.sin(a)*r,200+hash(i+2000)*600,Math.cos(a)*r],i*3);}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:'#c6c1ef',size:1.5,fog:false})));
 const sun=new THREE.Mesh(new THREE.SphereGeometry(75,32,16),material('#e937c3'));sun.position.set(600,180,1100);scene.add(sun);
 const lineCount=Math.ceil(CIRCUIT_LENGTH/6),linePositions=new Float32Array(lineCount*18),lineColors=new Float32Array(lineCount*18),lineGeo=new THREE.BufferGeometry();
 for(let i=0;i<lineCount;i++){
  const s=i/lineCount*CIRCUIT_LENGTH,offset=circuitIdealOffset(s),next=circuitIdealOffset(s+4),p=[circuitPoint(s,offset-.45,.07),circuitPoint(s+4,next-.45,.07),circuitPoint(s,offset+.45,.07),circuitPoint(s,offset+.45,.07),circuitPoint(s+4,next-.45,.07),circuitPoint(s+4,next+.45,.07)];
  p.forEach((q,j)=>linePositions.set([-q.x,q.y,q.z],i*18+j*3));
 }
 lineGeo.setAttribute('position',new THREE.BufferAttribute(linePositions,3));lineGeo.setAttribute('color',new THREE.BufferAttribute(lineColors,3));
 const line=new THREE.Mesh(lineGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));scene.add(line);
 const colors=[new THREE.Color('#399cff'),new THREE.Color('#45f79d'),new THREE.Color('#ff3858')],tint=new THREE.Color();
 const mirrors=createRaceMirrors(renderer,scene,driver.group,driver.mirrors,circuitFrame),mirrorRace=createRace();
 const mapPoints=Array.from({length:241},(_,i)=>circuitPoint(i/240*CIRCUIT_LENGTH));
 const minX=Math.min(...mapPoints.map(p=>p.x)),maxX=Math.max(...mapPoints.map(p=>p.x)),minZ=Math.min(...mapPoints.map(p=>p.z)),maxZ=Math.max(...mapPoints.map(p=>p.z)),scale=170/Math.max(maxX-minX,maxZ-minZ);
 const mapCanvas=stage.querySelector<HTMLCanvasElement>('#circuit-map')!;mapCanvas.width=400;mapCanvas.height=400;const ctx=mapCanvas.getContext('2d');
 const project=(p:{x:number;z:number})=>({x:100+(p.x-(minX+maxX)/2)*scale,y:100-(p.z-(minZ+maxZ)/2)*scale});
 let portraitOffset=0,lastLine=NaN,dirty=true;
 function resize(){dirty=true;const w=stage.clientWidth,h=stage.clientHeight;camera.aspect=w/h;const portrait=Math.max(1,1.3/camera.aspect);camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(70)/2)*portrait));portraitOffset=-(portrait-1)*.22;camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h);}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 function draw(run:CircuitRun,lineEnabled=true){
  dirty=false;
  const car=run.player,p=circuitPoint(car.distance,car.offset),forward=circuitFrame(car.distance+45);
  camera.position.set(-p.x,p.y+1.45,p.z);camera.lookAt(-p.x-Math.sin(car.heading)*45,forward.y-12,p.z+Math.cos(car.heading)*45);
  driver.group.position.y=portraitOffset;driver.update(car.speed,car.distance,car.steering,true,car.gForces);
  run.cars.filter(c=>c.id!==0).forEach((c,i)=>{const q=circuitPoint(c.distance,c.offset),model=opponents[i];model.position.set(-q.x,q.y,q.z);model.rotation.y=-c.heading;workshop.updateTrafficBrake(model,c.brake,run.elapsed,matchMedia('(prefers-reduced-motion: reduce)').matches);});
  line.visible=lineEnabled;
  if(lineEnabled&&(Math.abs(lastLine-car.speed)>.3||!Number.isFinite(lastLine))){
   for(let i=0;i<lineCount;i++){const target=circuitTargetSpeed(i/lineCount*CIRCUIT_LENGTH),ratio=car.speed/target;tint.copy(colors[1]);if(ratio>1.02)tint.lerp(colors[2],Math.min(1,(ratio-1.02)/.18));else if(ratio<.95)tint.lerp(colors[0],Math.min(1,(.95-ratio)/.25));for(let j=0;j<6;j++)tint.toArray(lineColors,i*18+j*3);}
   lineGeo.attributes.color.needsUpdate=true;lastLine=car.speed;
  }
  Object.assign(mirrorRace,{speed:car.speed,heading:car.heading,distance:car.distance,elapsed:run.elapsed});camera.updateMatrixWorld(true);mirrors.update(mirrorRace);composer.render();
  if(ctx){
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,200,200);ctx.lineJoin='round';ctx.beginPath();mapPoints.forEach((q,i)=>{const p=project(q);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.closePath();ctx.strokeStyle='#47ddeb';ctx.lineWidth=5;ctx.stroke();
   const line=project(circuitPoint(0));ctx.fillStyle='#fff';ctx.fillRect(line.x-5,line.y-2,10,4);
   for(const c of run.cars){const q=project(circuitPoint(c.distance,c.offset));ctx.fillStyle=c.id===0?'#d4ffff':'#ff54bc';ctx.beginPath();ctx.arc(q.x,q.y,c.id===0?4:2.8,0,Math.PI*2);ctx.fill();}
   mapCanvas.dataset.opponents='7';mapCanvas.dataset.lap=String(car.completed+1);
  }
 }
 function dispose(){observer.disconnect();mirrors.dispose();const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();for(const root of [scene,cockpitScene])root.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points){geometries.add(object.geometry);for(const m of Array.isArray(object.material)?object.material:[object.material])materials.add(m);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>{(m as THREE.MeshStandardMaterial).map?.dispose();m.dispose();});bloom.dispose();composer.dispose();renderer.dispose();}
 return {draw,dispose,renderer,get dirty(){return dirty;}};
}
