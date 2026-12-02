import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createCarWorkshop} from './race-car';
import {createFutureBike,setFutureBikeBrake} from './future-bike';
import {DEFAULT_VEHICLE,GARAGE_VEHICLES,type GarageVehicleId} from './vehicle-catalog';
import {DEFAULT_ORBIT,moveVehicleOrbit,vehicleView} from './vehicle-orbit';

function disposeModel(root:THREE.Object3D){
 const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments){geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);}});
 for(const material of materials){for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);material.dispose();}
 textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());
}
/** The actual code-native race models, with an independent showroom camera. */
export function createVehicleViewer(stage:HTMLElement,canvas:HTMLCanvasElement,initial:GarageVehicleId=DEFAULT_VEHICLE.id){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,50);
 scene.add(new THREE.HemisphereLight('#eaf3ff','#53617e',3));
 for(const [color,power,x,y,z] of [['#fff4ed',3.3,-5,9,7],['#9bdfff',1.8,6,4,-4]] as const){const light=new THREE.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);}
 // Local procedural studio reflections: no remote HDR, tracking or asset requests.
 const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.04,.1,100);
 scene.environment=environment.texture;scene.environmentIntensity=.65;room.dispose();pmrem.dispose();
 const floor=new THREE.GridHelper(12,24,'#36516c','#162c43');floor.position.y=-.018;scene.add(floor);
 let orbit={...DEFAULT_ORBIT},disposed=false,width=0,height=0,model:THREE.Group|undefined,selected:GarageVehicleId=initial;
 let carWorkshop:ReturnType<typeof createCarWorkshop>|undefined;
 let bikeCorners:THREE.Vector3[]=[];
 function render(){
  if(disposed||stage.clientWidth===0||stage.clientHeight===0)return;
  const w=stage.clientWidth,h=stage.clientHeight;if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const isBike=selected==='future-bike',centreY=isBike?.82:.6,centreZ=isBike?0:.25;
  let radius=Math.max(7.5,4.2/camera.aspect);
  if(isBike){
   // Fit the projected bounds for THIS angle, including top view and mobile.
   // A fixed orbit distance clips the nose/tail when looking down a long bike.
   const direction=new THREE.Vector3(Math.sin(orbit.yaw)*Math.cos(orbit.pitch),Math.sin(orbit.pitch),Math.cos(orbit.yaw)*Math.cos(orbit.pitch)),right=new THREE.Vector3(Math.cos(orbit.yaw),0,-Math.sin(orbit.yaw)),up=new THREE.Vector3().crossVectors(direction,right),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),centre=new THREE.Vector3(0,centreY,centreZ);
   radius=4.6;
   for(const corner of bikeCorners){const q=corner.clone().sub(centre),depth=q.dot(direction);radius=Math.max(radius,(depth+Math.abs(q.dot(right))/(tan*camera.aspect))*1.12,(depth+Math.abs(q.dot(up))/tan)*1.12);}
  }
  const horizontal=radius*Math.cos(orbit.pitch);
  camera.position.set(Math.sin(orbit.yaw)*horizontal,centreY+radius*Math.sin(orbit.pitch),centreZ+Math.cos(orbit.yaw)*horizontal);camera.lookAt(0,centreY,centreZ);
  renderer.render(scene,camera);stage.dataset.yaw=orbit.yaw.toFixed(4);stage.dataset.pitch=orbit.pitch.toFixed(4);
 }
 function select(id:GarageVehicleId){
  if(disposed)return;
  const vehicle=GARAGE_VEHICLES.find(v=>v.id===id);if(!vehicle)return;
  if(model){scene.remove(model);disposeModel(model);}
  selected=id;carWorkshop=id==='future-bike'?undefined:createCarWorkshop();model=carWorkshop?carWorkshop.traffic(0):createFutureBike();scene.add(model);orbit={...DEFAULT_ORBIT,yaw:id==='future-bike'?.95:DEFAULT_ORBIT.yaw};
  if(id==='future-bike'){const bounds=new THREE.Box3().setFromObject(model);bikeCorners=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])bikeCorners.push(new THREE.Vector3(x,y,z));}
  setBrake(false);
  stage.dataset.model=vehicle.model;canvas.setAttribute('aria-label',vehicle.name+' · 3D');render();
 }
 function setBrake(active:boolean){
  if(!model)return;
  const brake=active?{level:1 as const,hold:0}:undefined;
  if(selected==='future-bike')setFutureBikeBrake(model,brake,0,true);
  else carWorkshop?.updateTrafficBrake(model,brake,0,true);
  stage.dataset.brakePreview=active?'on':'off';stage.dataset.brakeBrightness=String(model.userData.brakeBrightness);
 }
 const resize=new ResizeObserver(render);resize.observe(stage);select(initial);
 return {select,brakePreview(active:boolean){
  if(disposed||!model)return;
  setBrake(active);
  if(active)orbit={yaw:Math.PI+.65,pitch:.20};render();
 },move(yaw:number,pitch:number){orbit=moveVehicleOrbit(orbit,yaw,pitch);render();},view(name:string){orbit=vehicleView(name);render();},dispose(){
  if(disposed)return;disposed=true;resize.disconnect();disposeModel(scene);environment.dispose();renderer.dispose();
 }};
}
