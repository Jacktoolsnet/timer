import {test,expect} from './fixtures';
test('opponent front-wing clearance is visible from the side, during overtaking and from the front',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/en/');
 const result=await page.evaluate(async()=>{
  const threePath='/node_modules/three/build/three.module.js',carPath='/src/lib/race-car.ts';
  const THREE=await import(threePath),{createCarWorkshop}=await import(carPath),workshop=createCarWorkshop();
  document.body.innerHTML='';document.body.style.cssText='margin:0;padding:16px;background:#091222;color:#e5f4ff;font:16px monospace';
  const width=Math.min(900,innerWidth-32),height=Math.round(width*.45),calls:number[]=[];
  const views=[{title:'Seitenansicht · Abstand vor dem Reifen',eye:[-8,.65,.28]},{title:'Schrägansicht · beim Vorbeifahren',eye:[6,2.8,7]},{title:'Vorderansicht · breiter, bodennaher Flügel',eye:[0,.65,8]}];
  for(let i=0;i<views.length;i++){
   const panel=document.createElement('section');panel.style.cssText='margin:0 auto 14px;max-width:900px';
   const title=document.createElement('p');title.textContent=views[i].title;panel.append(title);document.body.append(panel);
   const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(width,height);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;panel.append(renderer.domElement);
   const scene=new THREE.Scene();scene.background=new THREE.Color('#111c2c');scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));
   const light=new THREE.DirectionalLight('#ffcee9',3.1);light.position.set(-20,60,20);scene.add(light);
   const car=workshop.traffic(i);scene.add(car);
   const grid=new THREE.GridHelper(10,40,'#40536b','#23344a');grid.position.y=-.01;scene.add(grid);
   const span=2.6,camera=new THREE.OrthographicCamera(-span*width/height/2,span*width/height/2,span/2,-span/2,.1,50);
   camera.position.set(...views[i].eye);camera.lookAt(0,.65,.28);renderer.render(scene,camera);calls.push(renderer.info.render.calls);
  }
  return {calls,canvases:document.querySelectorAll('section canvas').length};
 });
 expect(result.canvases).toBe(3);expect(result.calls.every(n=>n<25)).toBe(true);expect(errors).toEqual([]);
 await page.screenshot({path:info.outputPath('opponent-front-wing-views.png'),fullPage:true});
});
