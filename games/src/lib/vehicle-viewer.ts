import * as THREE from 'three';
import {createCarWorkshop} from './race-car';
import {DEFAULT_VEHICLE} from './vehicle-catalog';
import {DEFAULT_ORBIT,moveVehicleOrbit,vehicleView} from './vehicle-orbit';
/** The actual complete racing model, no promotional image or replacement mesh. */
export function createVehicleViewer(stage:HTMLElement,canvas:HTMLCanvasElement){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,50);
 scene.add(new THREE.HemisphereLight('#eaf3ff','#53617e',3));
 for(const [color,power,x,y,z] of [['#fff4ed',3.3,-5,9,7],['#9bdfff',1.8,6,4,-4]] as const){const light=new THREE.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);}
 const car=createCarWorkshop().traffic(0);scene.add(car);
 const floor=new THREE.GridHelper(12,24,'#36516c','#162c43');floor.position.y=-.018;scene.add(floor);
 let orbit={...DEFAULT_ORBIT},disposed=false,width=0,height=0;
 stage.dataset.model=DEFAULT_VEHICLE.model;
 function render(){
  if(disposed||stage.clientWidth===0||stage.clientHeight===0)return;
  const w=stage.clientWidth,h=stage.clientHeight;if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  // Fit the whole unchanged collision-sized model, even in narrow portrait views.
  const radius=Math.max(7.5,4.2/camera.aspect),horizontal=radius*Math.cos(orbit.pitch);
  camera.position.set(Math.sin(orbit.yaw)*horizontal,.6+radius*Math.sin(orbit.pitch),.25+Math.cos(orbit.yaw)*horizontal);camera.lookAt(0,.6,.25);
  renderer.render(scene,camera);stage.dataset.yaw=orbit.yaw.toFixed(4);stage.dataset.pitch=orbit.pitch.toFixed(4);
 }
 const resize=new ResizeObserver(render);resize.observe(stage);render();
 return {move(yaw:number,pitch:number){orbit=moveVehicleOrbit(orbit,yaw,pitch);render();},view(name:string){orbit=vehicleView(name);render();},dispose(){
  if(disposed)return;disposed=true;resize.disconnect();
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  scene.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments){geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);}});
  for(const material of materials){for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);material.dispose();}
  textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());renderer.dispose();
 }};
}
