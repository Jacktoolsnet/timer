import {test,expect} from './fixtures';

test('red tail and brake signals stay distinguishable through the real HDR bloom for both vehicles',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('/en/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-workshop.ts',post='/node_modules/three/examples/jsm/postprocessing/';
  const THREE=await import(three),{createRaceWorkshop}=await import(path);
  const {EffectComposer}=await import(post+'EffectComposer.js'),{RenderPass}=await import(post+'RenderPass.js'),{UnrealBloomPass}=await import(post+'UnrealBloomPass.js'),{OutputPass}=await import(post+'OutputPass.js');
  document.body.innerHTML='';
  const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(900,600);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#070b1e');scene.fog=new THREE.FogExp2('#241736',.0011);scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));
  const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(22,700),new THREE.MeshStandardMaterial({color:'#9ba7c7',roughness:.55,metalness:.3}));floor.rotation.x=-Math.PI/2;scene.add(floor);
  const camera=new THREE.PerspectiveCamera(70,1.5,.08,1600);
  const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(900,600,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(900,600),.35,.25,.85);composer.addPass(bloom);composer.addPass(new OutputPass());
  const workshop=createRaceWorkshop(),vehicles=[workshop.traffic(0),workshop.traffic(1)];vehicles.forEach(v=>{v.visible=false;scene.add(v);});
  const montage=document.createElement('canvas');montage.width=1800;montage.height=1800;const ctx=montage.getContext('2d')!;
  const gl=renderer.getContext(),pixels=new Uint8Array(900*600*4),samples=[];
  for(const [index,vehicle] of vehicles.entries()){
   vehicle.visible=true;
   for(const distance of [8,30,70]){
    camera.position.set(0,1.35,-distance);camera.lookAt(0,.95,0);const values=[];
    for(const [row,level,time,reduced] of [[0,0,0,false],[1,1,0,false],[2,2,.3,false],[3,2,0,false],[4,2,.3,true]] as const){
     workshop.updateTrafficBrake(vehicle,{level,hold:.35},time,reduced);composer.render();gl.readPixels(0,0,900,600,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
     // Measure red chroma, not a hard saturation cutoff: at 70 m the small
     // bike lamp shares antialiased pixels with the silver body.
     let red=0;for(let i=0;i<pixels.length;i+=4)red+=Math.max(0,pixels[i]-Math.max(pixels[i+1],pixels[i+2]));values.push(red);
     if(distance===8&&row<3){ctx.drawImage(renderer.domElement,index*900,row*600);ctx.fillStyle='#070b1e';ctx.fillRect(index*900, row*600,900,30);ctx.fillStyle='#ffffff';ctx.font='16px sans-serif';ctx.fillText((index?'Motorcycle':'Car')+' · '+['Tail','Braking','Emergency low phase'][row],index*900+12,row*600+21);}
    }
    samples.push({vehicle:index?'bike':'car',distance,tail:values[0],brake:values[1],low:values[2],high:values[3],reduced:values[4]});
   }
   vehicle.visible=false;
  }
  document.body.append(montage);const error=gl.getError();bloom.dispose();composer.dispose();renderer.dispose();return {samples,error};
 });
 await page.locator('canvas').screenshot({path:info.outputPath('red-tail-and-brake-signals.png')});
 await info.attach('rear-signal-pixels',{body:JSON.stringify(result.samples),contentType:'application/json'});
 expect(result.error).toBe(0);
 for(const sample of result.samples){
  expect(sample.brake,`${sample.vehicle} ${sample.distance} m brake brighter`).toBeGreaterThan(sample.tail);
  expect(sample.high).toBe(sample.brake);expect(sample.high).toBeGreaterThan(sample.low);expect(sample.low).toBe(sample.tail);expect(sample.reduced).toBe(sample.brake);
 }
});
