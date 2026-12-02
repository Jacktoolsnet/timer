import {test,expect} from './fixtures';

test('GPU guard contains NaN, infinity and HDR overflow while preserving normal neon colours',async({page})=>{
 await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/finite-color-pass.ts';
  const THREE=await import(three),{FiniteColorPass}=await import(path),width=32,height=16,data=new Float32Array(width*height*4);
  for(let i=0;i<data.length;i+=4)data.set([.125,.25,.5,1],i);
  const pixel=(x:number,y:number)=>(y*width+x)*4;
  data.set([4.5,2.8,1.4,1],pixel(2,2));data.set([1e10,1e10,1e10,1],pixel(5,2));
  data.set([NaN,NaN,NaN,1],pixel(12,10));data.set([Infinity,Infinity,Infinity,1],pixel(17,8));data.set([-1,-1,-1,1],pixel(25,5));
  const texture=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.FloatType);texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.needsUpdate=true;
  const renderer=new THREE.WebGLRenderer(),input=new THREE.WebGLRenderTarget(width,height),output=new THREE.WebGLRenderTarget(width,height,{type:THREE.HalfFloatType});
  input.texture=texture;const pass=new FiniteColorPass();pass.setSize(width,height);pass.render(renderer,output,input);
  const encoded=new Uint16Array(data.length);renderer.readRenderTargetPixels(output,0,0,width,height,encoded);
  const decoded=Array.from(encoded,(v:number)=>THREE.DataUtils.fromHalfFloat(v)),at=(x:number,y:number)=>decoded.slice(pixel(x,y),pixel(x,y)+4);
  const error=renderer.getContext().getError(),result={allFinite:decoded.every(Number.isFinite),min:Math.min(...decoded),max:Math.max(...decoded),normal:at(0,0),neon:at(2,2),over:at(5,2),recovered:[at(12,10),at(17,8),at(25,5)],error};
  pass.dispose();input.dispose();output.dispose();renderer.dispose();return result;
 });
 expect(result.error).toBe(0);expect(result.allFinite).toBe(true);expect(result.min).toBeGreaterThanOrEqual(0);expect(result.max).toBeLessThanOrEqual(64);
 expect(result.normal).toEqual([.125,.25,.5,1]);expect(result.neon[0]).toBe(4.5);expect(result.neon[1]).toBeCloseTo(2.8,2);expect(result.neon[2]).toBeCloseTo(1.4,2);
 expect(result.over).toEqual([64,64,64,1]);for(const pixel of result.recovered)expect(pixel).toEqual(result.normal);
});

test('close mixed traffic passes both cockpits with active mirrors, lean and bloom without losing the world image',async({page},info)=>{
 test.setTimeout(180000);await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',workshopPath='/src/lib/race-workshop.ts',mirrorsPath='/src/lib/race-mirrors.ts',enginePath='/src/lib/race-engine.ts',compositePath='/src/lib/cockpit-compositing.ts',bikePath='/src/lib/bike-view.ts';
  const THREE=await import(three),{createRaceWorkshop}=await import(workshopPath),{createRaceMirrors}=await import(mirrorsPath),{createRace}=await import(enginePath),{addCockpitCompositing}=await import(compositePath),{createBikeView}=await import(bikePath);
  const post='/node_modules/three/examples/jsm/postprocessing/';
  const {EffectComposer}=await import(post+'EffectComposer.js'),{RenderPass}=await import(post+'RenderPass.js'),{UnrealBloomPass}=await import(post+'UnrealBloomPass.js'),{OutputPass}=await import(post+'OutputPass.js');
  document.body.innerHTML='';const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true});renderer.setSize(400,225);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;document.body.append(renderer.domElement);
  const world=new THREE.Scene(),cockpitScene=new THREE.Scene();world.background=new THREE.Color('#142441');world.fog=new THREE.FogExp2('#241736',.0011);
  for(const scene of [world,cockpitScene]){scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);}
  const road=new THREE.Mesh(new THREE.PlaneGeometry(22,700),new THREE.MeshStandardMaterial({color:'#9ba7c7',roughness:.55,metalness:.3}));road.rotation.x=-Math.PI/2;world.add(road);
  const workshop=createRaceWorkshop(),driver=workshop.cockpit(),camera=new THREE.PerspectiveCamera(70,400/225,.08,1600);cockpitScene.add(camera);camera.add(driver.group);
  const fill=new THREE.PointLight('#9abaff',1.2,5,1);fill.position.set(0,.35,-.35);camera.add(fill);
  const opponents=[workshop.traffic(0),workshop.traffic(1),workshop.traffic(2)];opponents.forEach(m=>world.add(m));
  const mirrors=createRaceMirrors(renderer,world,driver.group,driver.mirrors,()=>({y:0}),()=>({up:camera.up,forward:camera.getWorldDirection(new THREE.Vector3())})),race=createRace();
  const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(400,225,{type:THREE.HalfFloatType,samples:4}));composer.addPass(new RenderPass(world,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(400,225),.35,.25,.85),compositing=addCockpitCompositing(composer,cockpitScene,camera,bloom);composer.addPass(new OutputPass());
  const gl=renderer.getContext(),pixels=new Uint8Array(400*225*4),results=[];
  // Read the real pre-bloom half-float scene too, not only the final 8-bit image.
  const render=renderer.render.bind(renderer),hdr=new Uint16Array(400*225*4);let invalidHDR=0;
  renderer.render=(scene:import('three').Object3D,eye:import('three').Camera)=>{
   render(scene,eye);const target=renderer.getRenderTarget();
   if(scene===world&&eye===camera&&target){renderer.readRenderTargetPixels(target,0,0,400,225,hdr);for(let i=0;i<hdr.length;i++)if(!Number.isFinite(THREE.DataUtils.fromHalfFloat(hdr[i])))invalidHDR++;}
  };
  for(const id of ['future-racer','future-bike']){
   driver.setVehicle(id);compositing.setVehicle(id);const view=createBikeView();let minimumSky=Infinity,minimumFrame=Infinity;
   for(let frame=0;frame<32;frame++){
    const time=frame/10,turn=Math.sin(frame*.5),distance=12-frame*.8;
    camera.position.set(0,id==='future-bike'?1.23:1.45,0);camera.up.set(0,1,0);camera.lookAt(0,camera.position.y-(id==='future-bike'?5:14),45);
    driver.update(80,time*80,turn,true,{lateral:turn*1.6,longitudinal:0,total:Math.abs(turn)*1.6});
    const lean=view.update(time,80,turn*1.6,id==='future-bike');if(id==='future-bike'){camera.rotateZ(lean.camera);driver.group.rotation.z=lean.cockpit;}
    opponents[0].position.set(2.85+turn*.1,0,distance);opponents[1].position.set(-1.95+turn*.1,0,distance+.7);opponents[2].position.set(5.5,0,distance-2);
    opponents.forEach((opponent,i)=>workshop.updateTrafficBrake(opponent,{level:frame%3 as 0|1|2,hold:0},time,false,i===1?turn*.35:0));
    race.elapsed=time;camera.updateMatrixWorld(true);mirrors.update(race,true);composer.render();
    gl.readPixels(0,0,400,225,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let total=0,sky=0;
    for(let i=0;i<pixels.length;i+=4)total+=pixels[i]+pixels[i+1]+pixels[i+2];
    // Both upper corners stay clear of cockpit/traffic even during head roll.
    for(let y=205;y<225;y++)for(const start of [0,380])for(let x=start;x<start+20;x++){const i=(y*400+x)*4;sky+=pixels[i]+pixels[i+1]+pixels[i+2];}
    minimumFrame=Math.min(minimumFrame,total);minimumSky=Math.min(minimumSky,sky/800/3);
   }
   results.push({id,minimumFrame,minimumSky});
  }
  const error=gl.getError();mirrors.dispose();compositing.dispose();bloom.dispose();composer.dispose();return {results,error,invalidHDR};
 });
 await page.locator('canvas').screenshot({path:info.outputPath('close-traffic.png')});
 await info.attach('close-traffic-output',{body:JSON.stringify(result,null,2),contentType:'application/json'});
 expect(result.error).toBe(0);expect(result.invalidHDR).toBe(0);
 for(const row of result.results){expect(row.minimumSky,row.id).toBeGreaterThan(10);expect(row.minimumFrame,row.id).toBeGreaterThan(100000);}
});
