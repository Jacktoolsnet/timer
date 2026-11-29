import {test,expect} from '@playwright/test';
test('both mirror textures contain live rear objects, reverse horizontally and refresh without feedback errors',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.goto('/en/');
 const result=await page.evaluate(async()=>{
  const threePath='/node_modules/three/build/three.module.js',carPath='/src/lib/race-car.ts',mirrorPath='/src/lib/race-mirrors.ts',enginePath='/src/lib/race-engine.ts';
  const THREE=await import(threePath),{createCarWorkshop}=await import(carPath),{createRaceMirrors}=await import(mirrorPath),{createRace}=await import(enginePath);
  const renderer=new THREE.WebGLRenderer({antialias:false}),scene=new THREE.Scene();scene.background=new THREE.Color('#000000');
  const camera=new THREE.PerspectiveCamera(70,2,.1,300);scene.add(camera);camera.position.set(0,1.45,0);camera.lookAt(0,1.45,50);
  const driver=createCarWorkshop().cockpit();camera.add(driver.group);
  const red=new THREE.Mesh(new THREE.BoxGeometry(4,3,3),new THREE.MeshBasicMaterial({color:'#ff0808'}));red.position.set(7,1,-18);scene.add(red);
  const blue=new THREE.Mesh(new THREE.BoxGeometry(4,3,3),new THREE.MeshBasicMaterial({color:'#0808ff'}));blue.position.set(-7,1,-18);scene.add(blue);
  const mirrors=createRaceMirrors(renderer,scene,driver.group,driver.mirrors),race=createRace();race.heading=0;
  const scan=()=>mirrors.views.map((view:any)=>{
   const pixels=new Uint16Array(view.target.width*view.target.height*4);renderer.readRenderTargetPixels(view.target,0,0,view.target.width,view.target.height,pixels);
   let red=0,blue=0,hash=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i]>pixels[i+1]+100&&pixels[i]>pixels[i+2]+100)red++;if(pixels[i+2]>pixels[i+1]+100&&pixels[i+2]>pixels[i]+100)blue++;hash=(Math.imul(hash,31)+pixels[i]+pixels[i+2])>>>0;}return {red,blue,hash};
  });
  mirrors.update(race);const before=scan();red.position.x=1000;race.elapsed=.1;mirrors.update(race);const after=scan();
  const restored=driver.group.visible&&renderer.getRenderTarget()===null;mirrors.dispose();renderer.dispose();return {before,after,restored};
 });
 expect(result.restored).toBe(true);expect(result.before[0].hash).not.toBe(result.before[1].hash);
 for(let i=0;i<2;i++){expect(result.before[i].red).toBeGreaterThan(10);expect(result.before[i].blue).toBeGreaterThan(10);expect(result.after[i].red).toBe(0);expect(result.after[i].blue).toBeGreaterThan(10);expect(result.after[i].hash).not.toBe(result.before[i].hash);}
 expect(errors).toEqual([]);
});
