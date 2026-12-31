import {test,expect} from './fixtures';

type CockpitProbe={freeze:()=>void;misses:(points:{x:number;y:number}[])=>{x:number;y:number}[]};

test('turret armour fills the lower edge and the area behind touch controls on tall phones',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 // Probe the actual rendered cockpit and its camera without adding test hooks
 // to production. Freeze after countdown: this is a viewport, not a combat test.
 await page.route('**/src/lib/classic-invaders-scene.ts*',async route=>{
  const response=await route.fetch(),code=await response.text();
  const body=code.replace(/return\s*\{\s*renderer,\s*draw,\s*dispose\(\)/,`Object.assign(window,{cockpitCoverageProbe:{
   freeze(){renderer.setAnimationLoop(null);},
   misses(points){cockpit.updateMatrixWorld(true);eye.updateMatrixWorld(true);const meshes=[];cockpit.traverseVisible(object=>{if(object.isMesh&&!object.material.transparent)meshes.push(object);});const ray=new T.Raycaster();return points.filter(point=>{ray.setFromCamera(new T.Vector2(point.x,point.y),eye);return !ray.intersectObjects(meshes,false).length;});}
  }});return {renderer,draw,dispose()`);
  expect(body).not.toBe(code);await route.fulfill({response,body});
 });
 await page.setViewportSize({width:412,height:915});await page.goto('/de/jackinvaders/');
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await page.evaluate(()=>(window as unknown as {cockpitCoverageProbe:CockpitProbe}).cockpitCoverageProbe.freeze());
 const viewports=[{width:412,height:915},{width:393,height:873},{width:412,height:823},{width:448,height:998},{width:320,height:740},{width:915,height:412},{width:1440,height:1000}];
 for(const viewport of viewports){
  await page.setViewportSize(viewport);
  await expect.poll(()=>page.locator('#classic-canvas').evaluate(canvas=>({width:(canvas as HTMLCanvasElement).width,height:(canvas as HTMLCanvasElement).height}))).toEqual({width:Math.floor(viewport.width*.5),height:Math.floor(viewport.height*.5)});
  const points=Array.from({length:39},(_,i)=>({x:-.98+i*.049,y:-.98}));
  // Tall portrait displays must have solid armour across the lower 18%, not
  // just directly under button centres. Wide views keep their existing framing.
  if(viewport.width<viewport.height)for(const y of [-.9,-.8,-.7,-.64])for(const x of [-.98,-.75,-.5,-.25,0,.25,.5,.75,.98])points.push({x,y});
  if(info.project.name==='mobile'&&viewport.width<viewport.height)for(const button of await page.locator('#classic-pad,#classic-fire').all()){
   if(!(await button.isVisible()))continue;
   const bounds=(await button.boundingBox())!;
   for(const dx of [.1,.5,.9])for(const dy of [.1,.5,.9])points.push({x:(bounds.x+bounds.width*dx)/viewport.width*2-1,y:1-(bounds.y+bounds.height*dy)/viewport.height*2});
  }
  if(viewport.width===412&&viewport.height===915||viewport.width===915)await page.locator('#classic-stage').screenshot({path:info.outputPath('cockpit-'+viewport.width+'x'+viewport.height+'.png')});
  const misses=await page.evaluate(points=>(window as unknown as {cockpitCoverageProbe:CockpitProbe}).cockpitCoverageProbe.misses(points),points);
  expect(misses,'cockpit gaps at '+viewport.width+'×'+viewport.height).toEqual([]);
 }
 expect(errors).toEqual([]);
});
