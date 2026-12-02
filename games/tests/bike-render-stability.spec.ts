import {test,expect} from './fixtures';
test('banking bike cockpit stays visible with canopy and isolated world bloom',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-car.ts';const THREE=await import(three),{createCarWorkshop}=await import(path);
  const postprocessing='/node_modules/three/examples/jsm/postprocessing/';
  const {EffectComposer}=await import(postprocessing+'EffectComposer.js'),{RenderPass}=await import(postprocessing+'RenderPass.js'),{OutputPass}=await import(postprocessing+'OutputPass.js'),{UnrealBloomPass}=await import(postprocessing+'UnrealBloomPass.js');
  const compositingPath='/src/lib/cockpit-compositing.ts',{addCockpitCompositing}=await import(compositingPath);
  document.body.innerHTML='';const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(400,225);renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
  const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
  const camera=new THREE.PerspectiveCamera(70,400/225,.08,1600);scene.add(camera);const light=new THREE.PointLight('#9abaff',1.2,5,1);light.position.set(0,.35,-.35);camera.add(light);
  const driver=createCarWorkshop().cockpit();driver.setVehicle('future-bike');driver.update(100/3.6,100,0,true);camera.add(driver.group);
  const body=driver.group.getObjectByName('bike-cockpit-body'),hasCanopy=!!body.getObjectByName('closed-jet-glass-canopy'),transparentParts:string[]=[];
  body.traverse((object:import('three').Object3D)=>{const mesh=object as import('three').Mesh;if(mesh.isMesh)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(m.transparent)transparentParts.push(object.name);});
  const world=new THREE.Scene();world.background=new THREE.Color('#142441');const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(400,225,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(world,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(400,225),.35,.25,.85),compositing=addCockpitCompositing(composer,scene,camera,bloom);compositing.setVehicle('future-bike');composer.addPass(new OutputPass());
  // Exercise the actual composition order with full left/right lean, glass,
  // changing headings and bloom. No sampled frame may lose the world image.
  const gl=renderer.getContext(),pixels=new Uint8Array(80*40*4),samples:number[]=[];
  let baseline=0;
  for(let i=0;i<36;i++){
   const angle=Math.max(0,i)/35*Math.PI*2;
   const roll=Math.sin(angle)*.64;
   driver.update(100/3.6,100,Math.sin(angle),true);driver.group.rotation.z=roll*.2;
   camera.position.set(0,1.23,Math.max(0,i)*.8);camera.lookAt(Math.sin(angle)*45,1.23-5,camera.position.z+Math.cos(angle)*45);camera.rotateZ(roll*.8);camera.updateMatrixWorld(true);
   composer.render();gl.readPixels(160,150,80,40,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let brightness=0;for(let p=0;p<pixels.length;p+=4)brightness+=pixels[p]+pixels[p+1]+pixels[p+2];brightness/=80*40*3;
   if(i===0)baseline=brightness;samples.push(brightness);
  }
  const error=gl.getError();compositing.dispose();bloom.dispose();composer.dispose();return {samples,baseline,error,hasCanopy,transparentParts};
 });
 await page.locator('canvas').screenshot({path:info.outputPath('bike-restored-canopy.png')});
 expect(result.hasCanopy).toBe(true);expect(result.transparentParts).toEqual(['closed-jet-glass-canopy','bike-canopy-reflection-batch']);
 expect(result.error).toBe(0);expect(result.baseline).toBeGreaterThan(10);
 for(const sample of result.samples)expect(sample).toBeGreaterThan(result.baseline*.6);
});
