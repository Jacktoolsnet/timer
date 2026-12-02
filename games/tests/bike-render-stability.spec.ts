import {test,expect} from './fixtures';
test('bike rider has no canopy overlay across the road view while steering and banking',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-car.ts';const THREE=await import(three),{createCarWorkshop}=await import(path);
  const postprocessing='/node_modules/three/examples/jsm/postprocessing/';
  const {EffectComposer}=await import(postprocessing+'EffectComposer.js'),{RenderPass}=await import(postprocessing+'RenderPass.js'),{OutputPass}=await import(postprocessing+'OutputPass.js');
  document.body.innerHTML='';const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(400,225);renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
  const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
  const camera=new THREE.PerspectiveCamera(70,400/225,.08,1600);scene.add(camera);const light=new THREE.PointLight('#9abaff',1.2,5,1);light.position.set(0,.35,-.35);camera.add(light);
  const driver=createCarWorkshop().cockpit();driver.setVehicle('future-bike');driver.update(100/3.6,100,0,true);camera.add(driver.group);
  const body=driver.group.getObjectByName('bike-cockpit-body'),hasCanopy=!!body.getObjectByName('closed-jet-glass-canopy'),transparentParts:string[]=[];
  body.traverse((object:import('three').Object3D)=>{const mesh=object as import('three').Mesh;if(mesh.isMesh)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(m.transparent)transparentParts.push(object.name);});
  const world=new THREE.Scene();world.background=new THREE.Color('#142441');const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(400,225,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(world,camera));const cockpitPass=new RenderPass(scene,camera);cockpitPass.clear=false;cockpitPass.clearDepth=true;composer.addPass(cockpitPass);composer.addPass(new OutputPass());
  // Render the assembled rider cockpit, not isolated/hidden glazing. The area
  // above the dashboard must show the unaltered world even during full lean.
  const gl=renderer.getContext(),pixels=new Uint8Array(80*40*4),samples:number[]=[];
  let baseline=0;
  for(let i=-1;i<36;i++){
   const angle=Math.max(0,i)/35*Math.PI*2;
   driver.group.visible=i>=0;driver.update(100/3.6,100,Math.sin(angle),true);
   driver.group.rotation.z=Math.sin(angle)*.128;
   camera.position.set(0,1.23,Math.max(0,i)*.8);camera.lookAt(Math.sin(angle)*45,1.23-5,camera.position.z+Math.cos(angle)*45);camera.rotateZ(Math.sin(angle)*.512);camera.updateMatrixWorld(true);
   composer.render();gl.readPixels(160,150,80,40,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let brightness=0;for(let p=0;p<pixels.length;p+=4)brightness+=pixels[p]+pixels[p+1]+pixels[p+2];brightness/=80*40*3;
   if(i<0)baseline=brightness;else samples.push(brightness);
  }
  const error=gl.getError();composer.dispose();return {samples,baseline,error,hasCanopy,transparentParts};
 });
 await page.locator('canvas').screenshot({path:info.outputPath('bike-clear-road-view.png')});
 expect(result.hasCanopy).toBe(false);expect(result.transparentParts).toEqual([]);
 expect(result.error).toBe(0);expect(result.baseline).toBeGreaterThan(10);
 for(const sample of result.samples)expect(Math.abs(sample-result.baseline)).toBeLessThan(.1);
});
