import {test,expect} from './fixtures';
test('screen-edge amber lights follow real blind spots, resize and reduced motion',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/en/');
 await page.evaluate(async()=>{
  const scenePath='/src/lib/circuit-scene.ts',runPath='/src/lib/circuit-run.ts',coursePath='/src/lib/circuit-course.ts';
  const {createCircuitScene}=await import(scenePath),{createCircuitRun}=await import(runPath),{circuitFrame}=await import(coursePath);
  document.body.innerHTML='';document.body.style.cssText='margin:0;background:#080e22';
  const stage=document.createElement('div');stage.id='blind-spot-review';stage.style.cssText=`position:relative;width:${Math.min(1100,innerWidth)}px;height:${Math.min(620,innerHeight)}px`;
  const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:100%';stage.append(canvas);
  const map=document.createElement('canvas');map.id='circuit-map';map.style.display='none';stage.append(map);document.body.append(stage);
  const scene=createCircuitScene(canvas,stage),run=createCircuitRun();run.phase='racing';run.player.distance=600;run.player.offset=0;run.player.heading=circuitFrame(600).heading;run.player.speed=0;
  const rivals=run.cars.filter((c:any)=>c.id!==0);rivals.forEach((c:any,i:number)=>{c.distance=i<2?596:2000+i*30;c.offset=i===0?-6:6;c.heading=circuitFrame(c.distance).heading;c.speed=0;});
  (window as any).__blindSpotReview={draw(time:number,left=true,right=true){
   run.elapsed=time;rivals[0].distance=left?596:2000;rivals[1].distance=right?596:2030;scene.draw(run);

  },dispose:()=>scene.dispose()};
  return (window as any).__blindSpotReview.draw(0);
 });
 const stage=page.locator('#blind-spot-review'),left=stage.locator('[data-side=left]'),right=stage.locator('[data-side=right]');
 await expect(left).toHaveCSS('opacity','1');await expect(right).toHaveCSS('opacity','1');
 await expect(stage.locator('.blind-spot-warnings')).toHaveCSS('pointer-events','none');
 async function checkPosition(){
  const box=(await stage.boundingBox())!,l=(await left.boundingBox())!,r=(await right.boundingBox())!;
  expect(Math.abs(l.y+l.height/2-box.y-box.height/2)).toBeLessThan(1);
  expect(Math.abs(r.y+r.height/2-box.y-box.height/2)).toBeLessThan(1);
  expect(l.x-box.x).toBeLessThan(30);expect(box.x+box.width-r.x-r.width).toBeLessThan(30);
  expect(l.height).toBeGreaterThan(l.width*3);
 }
 await checkPosition();await stage.screenshot({path:info.outputPath('screen-warning-on.png')});
 await page.evaluate(()=>(window as any).__blindSpotReview.draw(.3));
 await expect(left).toHaveCSS('opacity','0');await expect(right).toHaveCSS('opacity','0');
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>(window as any).__blindSpotReview.draw(.3));
 await expect(left).toHaveCSS('opacity','1');await expect(right).toHaveCSS('opacity','1');
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>(window as any).__blindSpotReview.draw(0,true,false));
 await expect(left).toHaveCSS('opacity','1');await expect(right).toHaveCSS('opacity','0');
 // The lamps use stage-relative coordinates, also when a fullscreen resize changes its aspect ratio.
 await stage.evaluate(el=>{el.style.width='340px';el.style.height='700px';});await checkPosition();
 await page.evaluate(()=>(window as any).__blindSpotReview.draw(0,false,false));
 await expect(left).toHaveCSS('opacity','0');await expect(right).toHaveCSS('opacity','0');
 await page.evaluate(()=>(window as any).__blindSpotReview.dispose());await expect(stage.locator('.blind-spot-warnings')).toHaveCount(0);expect(errors).toEqual([]);
});

test('endless and both circuit pages install one screen-space warning pair below the menu',async({page})=>{
 test.setTimeout(120000);
 for(const name of ['jacktools-racer','jacktools-racer-circuit','jacktools-racer-speedway']){
  await page.goto(`/en/${name}/`);
  const root=page.locator('.blind-spot-warnings');await expect(root).toHaveCount(1,{timeout:45000});
  await expect(root.locator('.blind-spot-warning')).toHaveCount(2);
  await expect(root).toHaveCSS('z-index','2');await expect(root).toHaveAttribute('aria-hidden','true');
 }
});
