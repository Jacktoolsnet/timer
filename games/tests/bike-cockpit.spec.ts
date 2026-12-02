import {test,expect} from './fixtures';
test('bike has its own enclosed model-based cockpit, rather than a car handlebar assembly',async({page},info)=>{
 test.setTimeout(90000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-car.ts';const THREE=await import(three),{createCarWorkshop}=await import(path);
  document.body.innerHTML='';document.body.style.cssText='margin:0;background:#070b1e';
  const canvas=document.createElement('canvas');canvas.id='cockpit-studio';document.body.append(canvas);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});const w=innerWidth,h=innerWidth>700?innerWidth*9/16:420;renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#142441');scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));const sun=new THREE.DirectionalLight('#ffcee9',3.1);sun.position.set(-20,60,20);scene.add(sun);
  const portrait=Math.max(1,1.3/(w/h)),fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(70)/2)*portrait));const camera=new THREE.PerspectiveCamera(fov,w/h,.08,100);camera.lookAt(0,-5,45);scene.add(camera);
  const driver=createCarWorkshop().cockpit();driver.setVehicle('future-bike');driver.update(100/3.6,100,0,true);camera.add(driver.group);
  const grid=new THREE.GridHelper(100,50,'#22687e','#1a465c');grid.position.y=-1.23;scene.add(grid);
  driver.group.updateMatrixWorld(true);renderer.render(scene,camera);
  const body=driver.group.getObjectByName('bike-cockpit-body'),canopy=body.getObjectByName('closed-jet-glass-canopy');
  return {eye:body.position.toArray(),glass:canopy.material.side,glassDouble:THREE.DoubleSide,instruments:driver.group.getObjectByName('steering-speed-display').parent.name,mirrors:driver.mirrors.map((m:{position:{x:number}})=>m.position.x)};
 });
 expect(result.eye).toEqual([0,-1.23,-.28]);expect(result.glass).toBe(result.glassDouble);expect(result.instruments).toBe('bike-live-instruments');expect(result.mirrors.every((x:number)=>Math.abs(x)<.4)).toBe(true);
 await page.locator('#cockpit-studio').screenshot({path:info.outputPath('bike-cockpit-studio.png')});expect(errors).toEqual([]);
});
