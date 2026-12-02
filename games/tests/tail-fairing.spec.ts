import {test,expect} from './fixtures';
test('real rear lamp fairing and brake matrix render connected from behind and rear-quarter angles',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/en/jacktools-racer-modes/');
 const stats=await page.evaluate(async()=>{
  const three='/node_modules/three/build/three.module.js',path='/src/lib/race-car.ts';const T=await import(three),{createCarWorkshop}=await import(path),workshop=createCarWorkshop();
  document.body.innerHTML='';document.body.style.cssText='margin:0;background:#081326;color:#cfe5f5;font:14px system-ui';
  const calls:number[]=[];
  for(const [label,eye] of [['Heckansicht',[0,1,-8]],['Heck schräg',[-5,3,-6]]] as const){
   const title=document.createElement('p');title.textContent=label;title.style.cssText='padding:12px 20px;margin:0';document.body.append(title);
   const w=Math.min(innerWidth,1000),h=innerWidth>700?330:260,renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(w,h);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;document.body.append(renderer.domElement);
   const scene=new T.Scene();scene.background=new T.Color('#081326');scene.add(new T.HemisphereLight('#eaf3ff','#53617e',3));const light=new T.DirectionalLight('#fff4ed',3.3);light.position.set(-5,9,-7);scene.add(light);
   const car=workshop.traffic(0);scene.add(car);workshop.updateTrafficBrake(car,{level:1,hold:.35},0);
   const camera=new T.PerspectiveCamera(36,w/h,.1,50);camera.position.set(...eye);camera.lookAt(0,.64,-.25);renderer.render(scene,camera);calls.push(renderer.info.render.calls);
  }
  return calls;
 });
 expect(stats.every(n=>n<25)).toBe(true);expect(errors).toEqual([]);await page.screenshot({path:info.outputPath('rear-lamp-fairing.png'),fullPage:true});
});
