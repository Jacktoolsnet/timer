import {test,expect} from './fixtures';
test('bike cockpit keeps stable transparent glazing while travelling through the world',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-car.ts';const THREE=await import(three),{createCarWorkshop}=await import(path);
  const {EffectComposer}=await import('/node_modules/three/examples/jsm/postprocessing/EffectComposer.js'),{RenderPass}=await import('/node_modules/three/examples/jsm/postprocessing/RenderPass.js'),{OutputPass}=await import('/node_modules/three/examples/jsm/postprocessing/OutputPass.js');
  document.body.innerHTML='';const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(400,225);renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#142441');scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
  const camera=new THREE.PerspectiveCamera(70,400/225,.08,1600);scene.add(camera);const light=new THREE.PointLight('#9abaff',1.2,5,1);light.position.set(0,.35,-.35);camera.add(light);
  const driver=createCarWorkshop().cockpit();driver.setVehicle('future-bike');driver.update(100/3.6,100,0,true);camera.add(driver.group);
  const world=new THREE.Scene();world.background=new THREE.Color('#142441');scene.background=null;const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(400,225,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(world,camera));const cockpitPass=new RenderPass(scene,camera);cockpitPass.clear=false;cockpitPass.clearDepth=true;composer.addPass(cockpitPass);composer.addPass(new OutputPass());
  const gl=renderer.getContext(),pixels=new Uint8Array(400*225*4),samples:number[]=[];
  for(let i=0;i<36;i++){
   camera.position.set(0,1.23,i*.8);camera.lookAt(Math.sin(i*.001)*45,1.23-5,i*.8+45);camera.updateMatrixWorld(true);composer.render();gl.readPixels(0,0,400,225,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   let brightness=0;for(let p=0;p<pixels.length;p+=4)brightness+=pixels[p]+pixels[p+1]+pixels[p+2];samples.push(brightness/(400*225*3));
  }
  return samples;
 });
 console.log('frame luminance',result);await page.locator('canvas').screenshot({path:info.outputPath('bike-stability.png')});
 expect(Math.max(...result)-Math.min(...result)).toBeLessThan(2);
});
