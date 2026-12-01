import {test,expect} from './fixtures';
test('both production endless habitats render with a banked cockpit, opponents, road lights and continuous line',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.route('**/banked-endless-fixture/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><body style="margin:0;background:#050b22"><canvas id="view"></canvas><script type="module">
 import * as THREE from '/node_modules/three/build/three.module.js';
 import {EffectComposer} from '/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
 import {RenderPass} from '/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
 import {UnrealBloomPass} from '/node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
 import {OutputPass} from '/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
 import {createRaceRoad} from '/src/lib/race-road.ts';import {createEnvironment,asphaltTexture} from '/src/lib/race-environment.ts';
 import {createRace} from '/src/lib/race-engine.ts';import {createCarWorkshop} from '/src/lib/race-car.ts';import {createRacingLine} from '/src/lib/racing-line.ts';
 import {biomeAt,roadBank,roadHeading} from '/src/lib/race-course.ts';import {endlessPose} from '/src/lib/endless-pose.ts';
 import {createBoostStrips} from '/src/lib/boost-strips.ts';
 const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#view'),antialias:false});renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#241736',.0011);scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
 const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.08,1600),cockpitScene=new THREE.Scene();cockpitScene.add(camera);cockpitScene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));cockpitScene.add(sun.clone());
 const portrait=Math.max(1,1.3/camera.aspect);camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(70)/2)*portrait));camera.updateProjectionMatrix();
 const workshop=createCarWorkshop(),driver=workshop.cockpit();camera.add(driver.group);driver.group.position.y=-(portrait-1)*.22;
 const road=createRaceRoad(scene,new THREE.MeshStandardMaterial({color:'#9ba7c7',map:asphaltTexture(),roughness:.55,metalness:.3,side:THREE.DoubleSide})),env=createEnvironment(scene),line=createRacingLine(scene),boosts=createBoostStrips(scene),race=createRace();
 const traffic=Array.from({length:5},(_,i)=>{const m=workshop.traffic(i);scene.add(m);return m;});
 const target=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4}),composer=new EffectComposer(renderer,target);composer.addPass(new RenderPass(scene,camera));const cockpitPass=new RenderPass(cockpitScene,camera);cockpitPass.clear=false;cockpitPass.clearDepth=true;composer.addPass(cockpitPass);composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.35,.25,.85));composer.addPass(new OutputPass());
 window.drawHabitat=(biome,elapsed=0)=>{
  const start=Array.from({length:11},(_,i)=>i*1200).find(s=>biomeAt(s)===biome);let s=start+300;
  for(let d=start+260;d<start+900;d+=8)if(Math.abs(roadBank(d))>Math.abs(roadBank(s)))s=d;
  race.distance=s;race.heading=roadHeading(s);race.speed=80;
  road.update(s);env.update(s,8417,elapsed);line.update(race,true);boosts.update(race);
  const pose=endlessPose(s,0,race.heading);camera.position.copy(pose.position).addScaledVector(pose.up,1.45);camera.up.copy(pose.up);camera.lookAt(camera.position.clone().addScaledVector(pose.forward,45).addScaledVector(pose.up,-14));driver.update(80,s,0,false);
  traffic.forEach((m,i)=>{const d=s+30+i*32,p=endlessPose(d,[-5,0,5][i%3],roadHeading(d));m.position.copy(p.position);m.position.z=d-s;m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(p.right,p.up,p.forward));});
  composer.render();document.body.dataset.biome=biome;document.body.dataset.bank=String(roadBank(s));document.body.dataset.ready='true';
 };window.drawHabitat('canyon');
 </script></body></html>`}));
 await page.goto('/banked-endless-fixture/');await expect(page.locator('body')).toHaveAttribute('data-ready','true',{timeout:60000});
 for(const biome of ['canyon','energy']){
  await page.evaluate(b=>((window as any).drawHabitat)(b),biome);await expect(page.locator('body')).toHaveAttribute('data-biome',biome);
  expect(Math.abs(Number(await page.locator('body').getAttribute('data-bank')))).toBeGreaterThan(.13);
  await page.screenshot({path:info.outputPath(biome+'-banked-endless.png')});
 }
 const still=await page.screenshot();
 await page.evaluate(()=>((window as any).drawHabitat)('energy',6));
 const animated=await page.screenshot();expect(animated.equals(still)).toBe(false);
 await page.evaluate(()=>((window as any).drawHabitat)('energy',0));
 const frozen=await page.screenshot();await page.waitForTimeout(150);expect((await page.screenshot()).equals(frozen)).toBe(true);
 expect(errors).toEqual([]);
});
