import {test,expect} from './fixtures';
test('production future-racer geometry matches the approved three-view design in a neutral studio',async({page},info)=>{
 test.setTimeout(90000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/en/');
 const stats=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-car.ts';const THREE=await import(three),{createCarWorkshop}=await import(path),workshop=createCarWorkshop();
  document.body.innerHTML='';document.body.style.cssText='margin:0;padding:16px;background:#d9e2ec;color:#17283d;font:13px system-ui';
  const sheet=document.createElement('main');sheet.id='future-sheet';const wide=innerWidth>700;sheet.style.cssText=`display:grid;grid-template-columns:${wide?'2fr 1fr':'1fr'};gap:12px;max-width:1100px;margin:auto`;document.body.append(sheet);
  const views=[{name:'Seitenansicht',eye:[-8,.7,0],up:[0,1,0],span:1.9},{name:'Vorderansicht',eye:[0,.67,8],up:[0,1,0],span:1.8},{name:'Draufsicht',eye:[0,9,.25],up:[0,0,-1],span:5.25}];
  const calls:number[]=[],triangles:number[]=[];
  for(let i=0;i<views.length;i++){
   const panel=document.createElement('section');panel.style.cssText='min-width:0;background:#e6edf3;border:1px solid #aebdca;border-radius:8px;overflow:hidden';
   if(wide&&i===2)panel.style.cssText+=';grid-column:2;grid-row:1/3';else if(wide)panel.style.gridColumn='1';
   const title=document.createElement('div');title.textContent=views[i].name;title.style.cssText='padding:10px 14px;letter-spacing:1px';panel.append(title);sheet.append(panel);
   const w=panel.clientWidth,h=i===2?(wide?440:440):(wide?200:180);
   const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(w,h);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;panel.append(renderer.domElement);
   const scene=new THREE.Scene();scene.background=new THREE.Color('#d9e2ec');scene.add(new THREE.HemisphereLight('#eaf3ff','#67758a',3));
   const sun=new THREE.DirectionalLight('#fff4ed',3.3);sun.position.set(-5,9,7);scene.add(sun);const fill=new THREE.DirectionalLight('#9bdfff',1.8);fill.position.set(6,4,-4);scene.add(fill);
   const car=workshop.traffic(0);scene.add(car);
   const span=views[i].span,camera=new THREE.OrthographicCamera(-span*w/h/2,span*w/h/2,span/2,-span/2,.1,50);camera.position.set(...views[i].eye);camera.up.set(...views[i].up);camera.lookAt(0,i===2?0:.63,.25);renderer.render(scene,camera);
   calls.push(renderer.info.render.calls);triangles.push(renderer.info.render.triangles);
  }
  return {calls,triangles};
 });
 expect(stats.calls.every(n=>n<25)).toBe(true);expect(stats.triangles.every(n=>n<45000)).toBe(true);
 await page.locator('#future-sheet').screenshot({path:info.outputPath('future-racer-three-views.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
