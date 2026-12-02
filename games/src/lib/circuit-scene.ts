import {createBikeView} from './bike-view';
import {addCockpitCompositing} from './cockpit-compositing';
import {createBlindSpotWarnings} from './blind-spot-warning';
import {createSpeedwayArena} from './speedway-arena';
import {circuitPose} from './circuit-pose';
import type {RoadCourse} from './road-frame';
import {blindSpots} from './blind-spot';
import {createCircuitRoad} from './circuit-road';
import {createCircuitEnvironment} from './circuit-environment';
import {circuitRacingPoint,circuitLineTargetSpeed} from './circuit-racing-path';
import {createRacingRibbon} from './racing-ribbon';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {NEON_CIRCUIT,coursePoint} from './circuit-course';
import {type CircuitRun} from './circuit-run';
import {createRaceWorkshop,bikeLean} from './race-workshop';
import {asphaltTexture} from './race-environment';
import {createRaceMirrors} from './race-mirrors';
import {createRace} from './race-engine';
/** Full closed world, not an endless road wrapped/reset at a lap boundary. */
export function createCircuitScene(canvas:HTMLCanvasElement,stage:HTMLElement,course:RoadCourse=NEON_CIRCUIT){
 const warnings=createBlindSpotWarnings(stage);
 const CIRCUIT_LENGTH=course.length,circuitFrame=course.sample,circuitPoint=(s:number,o=0,h=0)=>coursePoint(course,s,o,h);
 // Keep the last complete frame visible when Chrome recomposites the canvas.
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#070b1e');scene.fog=new THREE.FogExp2('#241736',.0011);
 const camera=new THREE.PerspectiveCamera(70,16/9,.08,1800),cockpitScene=new THREE.Scene();cockpitScene.add(camera);
 const light=new THREE.DirectionalLight('#ffcee9',3.1);light.position.set(-20,60,20);
 for(const root of [scene,cockpitScene]){root.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));root.add(light.clone());}
 const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(scene,camera));
 const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.35,.25,.85);
 const cockpitCompositing=addCockpitCompositing(composer,cockpitScene,camera,bloom);composer.addPass(new OutputPass());
 const workshop=createRaceWorkshop(),driver=workshop.cockpit();camera.add(driver.group);
 const fill=new THREE.PointLight('#9abaff',1.2,5,1);fill.position.set(0,.35,-.35);camera.add(fill);
 const opponents=Array.from({length:7},(_,i)=>{const model=workshop.traffic(i);scene.add(model);return model;});
 stage.dataset.bikes=String(opponents.filter(model=>model.userData.vehicleId==='future-bike').length);
 const material=(color:string)=>new THREE.MeshBasicMaterial({color,toneMapped:false,side:THREE.DoubleSide});
 const asphalt=new THREE.MeshStandardMaterial({color:'#9ba7c7',map:asphaltTexture(),roughness:.55,metalness:.3,side:THREE.DoubleSide});
 const road=createCircuitRoad(scene,asphalt,course),{cyan,metal}=road.materials,magenta=material('#ef36b5');
 const environment=course.id==='jacktools-speedway'?createSpeedwayArena(scene,course):createCircuitEnvironment(scene);
 const cube=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
 function instances(name:string,n:number,mat:THREE.Material,build:(i:number)=>{x:number;y:number;z:number;w:number;h:number;d:number;heading?:number}){
  const mesh=new THREE.InstancedMesh(cube,mat,n);mesh.name=name;
  for(let i=0;i<n;i++){const p=build(i);dummy.position.set(-p.x,p.y,p.z);dummy.rotation.set(0,-(p.heading??0),0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}scene.add(mesh);return mesh;
 }
 // Actual start grid: two columns, four staggered rows, same physical coordinates.
 instances('circuit-grid',16,material('#94cbd4'),i=>{const slot=Math.floor(i/2),p=circuitPoint(-Math.floor(slot/2)*11-(slot%2)*2,(slot%2?3:-3)+(i%2?1.6:-1.6),.055);return {...p,w:.12,h:.02,d:5,heading:circuitFrame(-Math.floor(slot/2)*11-(slot%2)*2).heading};});
 const start=circuitFrame(0),gate=new THREE.Group();gate.name='circuit-start-finish';gate.position.set(-start.x,start.y,start.z);gate.rotation.y=-start.heading;
 for(const side of [-1,1]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.7,7,.8),metal);pillar.position.set(side*11,3.5,0);gate.add(pillar);const neon=new THREE.Mesh(new THREE.BoxGeometry(.18,6,.85),cyan);neon.position.set(side*10.58,3.4,0);gate.add(neon);}
 const bar=new THREE.Mesh(new THREE.BoxGeometry(22.7,.7,.9),magenta);bar.position.y=7;gate.add(bar);
 for(let i=0;i<20;i++)for(let j=0;j<2;j++){const tile=new THREE.Mesh(new THREE.BoxGeometry(1,.02,1),material((i+j)%2?'#8296ac':'#10152b'));tile.position.set(i-9.5,.065,j-.5);gate.add(tile);}scene.add(gate);
 const lineCount=Math.ceil(CIRCUIT_LENGTH/2),ribbon=createRacingRibbon(lineCount),lineGeo=ribbon.geometry;
 const lineDistances=Array.from({length:lineCount+1},(_,i)=>i/lineCount*CIRCUIT_LENGTH);
 ribbon.update(lineDistances.map(s=>{const p=circuitRacingPoint(s,course);return {x:-p.x,y:p.y,z:p.z};}),true);
 const lineTargets=lineDistances.map(s=>circuitLineTargetSpeed(s,course));
 const line=new THREE.Mesh(lineGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));line.name='circuit-racing-line';scene.add(line);
 const mirrors=createRaceMirrors(renderer,scene,driver.group,driver.mirrors,circuitFrame,()=>({up:camera.up,forward:camera.getWorldDirection(new THREE.Vector3())})),mirrorRace=createRace();
 const mapPoints=Array.from({length:241},(_,i)=>circuitPoint(i/240*CIRCUIT_LENGTH));
 const minX=Math.min(...mapPoints.map(p=>p.x)),maxX=Math.max(...mapPoints.map(p=>p.x)),minZ=Math.min(...mapPoints.map(p=>p.z)),maxZ=Math.max(...mapPoints.map(p=>p.z)),scale=170/Math.max(maxX-minX,maxZ-minZ);
 const mapCanvas=stage.querySelector<HTMLCanvasElement>('#circuit-map')!;mapCanvas.width=400;mapCanvas.height=400;const ctx=mapCanvas.getContext('2d');
 const project=(p:{x:number;z:number})=>({x:100+(p.x-(minX+maxX)/2)*scale,y:100-(p.z-(minZ+maxZ)/2)*scale});
 const bikeView=createBikeView();
 let portraitOffset=0,lastLine=NaN,dirty=true,surfaceWidth=0,surfaceHeight=0;
 let lastRun:CircuitRun|undefined,lastLineEnabled=true;
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||w===surfaceWidth&&h===surfaceHeight)return;surfaceWidth=w;surfaceHeight=h;dirty=true;camera.aspect=w/h;const portrait=Math.max(1,1.3/camera.aspect);camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(70)/2)*portrait));portraitOffset=-(portrait-1)*.22;camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h);if(lastRun)draw(lastRun,lastLineEnabled);}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 function draw(run:CircuitRun,lineEnabled=true){
  dirty=false;lastRun=run;lastLineEnabled=lineEnabled;
  const car=run.player,p=circuitPoint(car.distance,car.offset),pose=circuitPose(course,car.distance,car.offset,car.heading);
  environment.update(-p.x,p.z,run.cars.filter(c=>c.distance>car.distance).length+1,car.completed+1);
  const eyeHeight=car.vehicleId==='future-bike'?1.23:1.45,lookDown=car.vehicleId==='future-bike'?5:12;
  camera.up.set(pose.up.x,pose.up.y,pose.up.z);
  camera.position.set(pose.position.x+pose.up.x*eyeHeight,pose.position.y+pose.up.y*eyeHeight,pose.position.z+pose.up.z*eyeHeight);
  camera.lookAt(camera.position.x+pose.forward.x*45-pose.up.x*lookDown,camera.position.y+pose.forward.y*45-pose.up.y*lookDown,camera.position.z+pose.forward.z*45-pose.up.z*lookDown);
  driver.group.position.y=car.vehicleId==='future-bike'?0:portraitOffset;driver.setVehicle(car.vehicleId??'future-racer');driver.update(car.speed,car.distance,car.steering,true,car.gForces,car.reversing);
  const view=bikeView.update(run.elapsed,car.speed,car.gForces.lateral,car.vehicleId==='future-bike',matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(car.vehicleId==='future-bike'){camera.rotateZ(view.camera);driver.group.rotation.z=view.cockpit;}
  stage.dataset.lean=String(car.vehicleId==='future-bike'?-view.lean:driver.group.rotation.z);stage.dataset.cameraRoll=String(view.camera);stage.dataset.cockpitRoll=String(driver.group.rotation.z);
  run.cars.filter(c=>c.id!==0).forEach((c,i)=>{const q=circuitPoint(c.distance,c.offset),model=opponents[i];model.visible=c.finishTime===null;if(!model.visible)return;model.position.set(-q.x,q.y,q.z);const frame=circuitPose(course,c.distance,c.offset,c.heading);model.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(frame.right.x,frame.right.y,frame.right.z),new THREE.Vector3(frame.up.x,frame.up.y,frame.up.z),new THREE.Vector3(frame.forward.x,frame.forward.y,frame.forward.z)));workshop.updateTrafficBrake(model,c.brake,run.elapsed,matchMedia('(prefers-reduced-motion: reduce)').matches,bikeLean(c.speed,c.gForces.lateral));});
  line.visible=lineEnabled;
  if(lineEnabled&&(Math.abs(lastLine-car.speed)>.3||!Number.isFinite(lastLine))){
   ribbon.pace(car.speed,lineTargets,true);lastLine=car.speed;
  }
  warnings.update(blindSpots(car,run.cars.filter(c=>c.finishTime===null),circuitPoint,CIRCUIT_LENGTH,circuitFrame(car.distance).bank),run.elapsed,matchMedia('(prefers-reduced-motion: reduce)').matches);
  Object.assign(mirrorRace,{speed:car.speed,heading:car.heading,distance:car.distance,elapsed:run.elapsed});camera.updateMatrixWorld(true);mirrors.update(mirrorRace);cockpitCompositing.setVehicle(car.vehicleId);composer.render();
  if(ctx){
   ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,200,200);ctx.lineJoin='round';ctx.beginPath();mapPoints.forEach((q,i)=>{const p=project(q);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.closePath();ctx.strokeStyle='#47ddeb';ctx.lineWidth=5;ctx.stroke();
   const line=project(circuitPoint(0));ctx.fillStyle='#fff';ctx.fillRect(line.x-5,line.y-2,10,4);
   for(const c of run.cars){if(c.id!==0&&c.finishTime!==null)continue;const q=project(circuitPoint(c.distance,c.offset));ctx.fillStyle=c.id===0?'#d4ffff':'#ff54bc';ctx.beginPath();ctx.arc(q.x,q.y,c.id===0?4:2.8,0,Math.PI*2);ctx.fill();}
   mapCanvas.dataset.opponents='7';mapCanvas.dataset.lap=String(car.completed+1);
  }
 }
 function dispose(){warnings.dispose();observer.disconnect();mirrors.dispose();const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();for(const root of [scene,cockpitScene])root.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points){geometries.add(object.geometry);for(const m of Array.isArray(object.material)?object.material:[object.material])materials.add(m);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>{(m as THREE.MeshStandardMaterial).map?.dispose();m.dispose();});cockpitCompositing.dispose();bloom.dispose();composer.dispose();renderer.dispose();}
 return {draw,dispose,renderer,get dirty(){return dirty;}};
}
