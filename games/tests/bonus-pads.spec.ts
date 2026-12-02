import {test,expect} from './fixtures';
test('all three bonus-choice pairs have distinct production symbols, colours and road-conformed markings',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/bonus-pad-fixture/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><body style="margin:0;background:#050b22"><canvas id="view"></canvas><script type="module">
 import * as THREE from '/node_modules/three/build/three.module.js';
 import {EffectComposer} from '/node_modules/three/examples/jsm/postprocessing/EffectComposer.js';
 import {RenderPass} from '/node_modules/three/examples/jsm/postprocessing/RenderPass.js';
 import {UnrealBloomPass} from '/node_modules/three/examples/jsm/postprocessing/UnrealBloomPass.js';
 import {OutputPass} from '/node_modules/three/examples/jsm/postprocessing/OutputPass.js';
 import {createRaceRoad} from '/src/lib/race-road.ts';import {createEnvironment,asphaltTexture} from '/src/lib/race-environment.ts';
 import {createRace} from '/src/lib/race-engine.ts';import {createCarWorkshop} from '/src/lib/race-car.ts';import {createRacingLine} from '/src/lib/racing-line.ts';
 import {roadPadsBetween} from '/src/lib/boost-layout.ts';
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

 window.drawChoice=(first,second,ahead=45)=>{
  const pads=roadPadsBetween(8417,0,180000),pad=pads.find(p=>p.choice===0&&biomeAt(p.distance)!=='tunnel'&&[p.kind,...pads.filter(q=>q.id===p.id&&q.choice===1).map(q=>q.kind)].sort().join(',')===[first,second].sort().join(','));
  if(!pad)throw new Error('Missing pair');const s=pad.distance-ahead;race.distance=s;race.heading=roadHeading(s);race.padLast=-1;
  road.update(s);env.update(s);boosts.update(race);line.update(race,false);traffic.forEach(m=>m.visible=false);
  const pose=endlessPose(s,0,race.heading);camera.position.copy(pose.position).addScaledVector(pose.up,1.45);camera.up.copy(pose.up);camera.lookAt(camera.position.clone().addScaledVector(pose.forward,45).addScaledVector(pose.up,-14));driver.update(0,s,0,false);
  const bridge=boosts.gantries.group.children.find(b=>b.visible&&b.userData.padId===pad.id);document.body.dataset.signs=bridge.children.filter(s=>s.name==='bonus-glass-sign'&&s.visible).map(s=>s.userData.pad.kind).sort().join(',');
  composer.render();document.body.dataset.pair=[first,second].sort().join(',');document.body.dataset.visible=boosts.group.children.filter(m=>m.visible&&m.userData.pad.id===pad.id).map(m=>m.userData.pad.kind).sort().join(',');document.body.dataset.ready='true';
 };window.drawChoice('boost','time');
 </script></body></html>`}));
 await page.goto('/bonus-pad-fixture/');await expect(page.locator('body')).toHaveAttribute('data-ready','true',{timeout:45000});
 for(const pair of [['boost','time'],['boost','repair'],['time','repair']]){
  await page.evaluate(p=>((window as any).drawChoice)(...p),pair);const kinds=[...pair].sort().join(',');await expect(page.locator('body')).toHaveAttribute('data-visible',kinds);await expect(page.locator('body')).toHaveAttribute('data-signs',kinds);
  await page.evaluate(p=>((window as any).drawChoice)(...p,90),pair);await page.screenshot({path:info.outputPath(pair.join('-')+'-approach.png')});
  await page.evaluate(p=>((window as any).drawChoice)(...p,45),pair);
  await page.screenshot({path:info.outputPath(pair.join('-')+'.png')});
  await page.evaluate(p=>((window as any).drawChoice)(...p,15),pair);await page.screenshot({path:info.outputPath(pair.join('-')+'-close.png')});
 }
 expect(errors).toEqual([]);
});

test('time and repair cues use independent effects, play once, and never replay missed muted events',async({page})=>{
 await page.route('**/bonus-audio-fixture/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body><button>Audio</button></body></html>'}));
 await page.goto('/bonus-audio-fixture/');await page.locator('button').click();
 const result=await page.evaluate(async()=>{
  const path='/src/lib/race-audio.ts',engine='/src/lib/race-engine.ts';const {RaceAudio}=await import(path),{createRace,emptyControls}=await import(engine);
  const Native=window.AudioContext;let context:AudioContext|null=null;
  (window as any).AudioContext=class extends Native{constructor(){super();context=this;}};
  const audio=new RaceAudio({sound:true,music:false});audio.setPlaying(true);const ctx=context! as AudioContext;await ctx.resume();
  const notes:number[]=[];const create=ctx.createOscillator.bind(ctx);ctx.createOscillator=()=>{const osc=create(),start=osc.start.bind(osc);osc.start=(at?:number)=>{notes.push(osc.frequency.value);start(at);};return osc;};
  const race=createRace(),input=emptyControls();audio.update(race,input);race.timePadCount=1;audio.update(race,input);audio.update(race,input);const time=notes.slice();
  race.repairPadCount=1;audio.update(race,input);audio.update(race,input);const repair=notes.slice(time.length);
  await audio.setEnabled(false);race.timePadCount=2;race.repairPadCount=2;audio.update(race,input);await audio.setEnabled(true);audio.update(race,input);const muted=notes.length;
  audio.setPlaying(false);race.timePadCount=3;race.repairPadCount=3;audio.update(race,input);audio.setPlaying(true);await ctx.resume();audio.update(race,input);const paused=notes.length;
  const channels=audio.channels;audio.dispose();return {time,repair,muted,paused,channels};
 });
 expect(result.time).toHaveLength(3);expect(result.repair).toHaveLength(3);expect(result.time).not.toEqual(result.repair);expect(result.muted).toBe(6);expect(result.paused).toBe(6);expect(result.channels).toEqual({sound:true,music:false});
});
