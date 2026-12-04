import {test,expect} from './fixtures';

test('traffic motorcycle is brighter from behind at increasing distances and its red rear signal remains visible while braking',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',bikePath='/src/lib/future-bike.ts',workshopPath='/src/lib/race-workshop.ts';
  const THREE=await import(three),{createFutureBike,setFutureBikeBrake}=await import(bikePath),{createRaceWorkshop}=await import(workshopPath);
  const post='/node_modules/three/examples/jsm/postprocessing/';
  const {EffectComposer}=await import(post+'EffectComposer.js'),{RenderPass}=await import(post+'RenderPass.js'),{UnrealBloomPass}=await import(post+'UnrealBloomPass.js'),{OutputPass}=await import(post+'OutputPass.js');
  document.body.innerHTML='';const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(800,450);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;document.body.append(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#070b1e');scene.fog=new THREE.FogExp2('#241736',.0011);
  scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(22,700),new THREE.MeshStandardMaterial({color:'#9ba7c7',roughness:.55,metalness:.3}));road.rotation.x=-Math.PI/2;scene.add(road);
  const previous=createFutureBike(),enhanced=createRaceWorkshop().traffic(1);scene.add(previous,enhanced);
  const camera=new THREE.PerspectiveCamera(70,800/450,.08,1600);
  const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(800,450,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(800,450),.35,.25,.85);composer.addPass(bloom);composer.addPass(new OutputPass());
  const gl=renderer.getContext(),pixels=new Uint8Array(80*50*4);
  const measure=()=>{composer.render();gl.readPixels(360,200,80,50,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let sum=0,bright=0,peak=0,redEnergy=0;for(let i=0;i<pixels.length;i+=4){const value=pixels[i]+pixels[i+1]+pixels[i+2];redEnergy+=Math.max(0,pixels[i]-Math.max(pixels[i+1],pixels[i+2])*1.5);sum+=value;peak=Math.max(peak,value);if(value>650)bright++;}return {sum,bright,peak,redEnergy};};
  const samples=[];
  for(const distance of [30,60,120]){
   camera.position.set(0,1.45,-distance);camera.lookAt(0,1.1,0);
   previous.visible=true;enhanced.visible=false;const before=measure();
   previous.visible=false;enhanced.visible=true;const after=measure();samples.push({distance,before,after});
  }
  const bike=enhanced.children[0],beacon=bike.getObjectByName('bike-rear-visibility-batch'),steady=beacon.material.color.clone();
  setFutureBikeBrake(bike,{level:2,hold:0},.3);const unchanged=beacon.material.color.equals(steady);
  camera.position.set(0,1.35,-8);camera.lookAt(0,.9,0);composer.render();
  const error=gl.getError();bloom.dispose();composer.dispose();return {samples,unchanged,error,red:steady.r>steady.g*10&&steady.r>steady.b*10};
 });
 await page.locator('canvas').screenshot({path:info.outputPath('bike-rear-visibility.png')});
 await info.attach('rear-visibility-samples',{body:JSON.stringify(result.samples),contentType:'application/json'});
 expect(result.error).toBe(0);expect(result.unchanged).toBe(true);expect(result.red).toBe(true);
 for(const sample of result.samples){expect(sample.after.sum,`${sample.distance} m`).toBeGreaterThan(sample.before.sum);}
});
