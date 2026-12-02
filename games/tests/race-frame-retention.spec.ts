import {test,expect} from './fixtures';
test('bike circuit frames survive browser presentation and resize without a blank canvas',async({page})=>{
 test.setTimeout(180000);await page.goto('/de/jacktools-racer-modes/');
 const result=await page.evaluate(async()=>{
  const scenePath='/src/lib/circuit-scene.ts',runPath='/src/lib/circuit-run.ts',coursePath='/src/lib/circuit-course.ts',ovalPath='/src/lib/speedway-course.ts';
  const {createCircuitScene}=await import(scenePath),{createCircuitRun,stepCircuitRun}=await import(runPath),{NEON_CIRCUIT}=await import(coursePath),{SPEEDWAY_COURSE}=await import(ovalPath);
  document.body.innerHTML='';const results=[];
  const presented=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  for(const course of [NEON_CIRCUIT,SPEEDWAY_COURSE]){
   const stage=document.createElement('div');stage.style.cssText='position:relative;width:400px;height:225px';document.body.append(stage);
   const canvas=document.createElement('canvas'),map=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%';map.id='circuit-map';map.hidden=true;stage.append(canvas,map);
   const view=createCircuitScene(canvas,stage,course),run=createCircuitRun(course);run.player.vehicleId='future-bike';run.phase='racing';
   const gl=view.renderer.getContext();
   const read=()=>{const pixels=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];return sum;};
   let minimum=Infinity,maxLostPixels=0;
   for(let frame=0;frame<24;frame++){
    const controls={gas:true,brake:false,left:frame>=8&&frame<16,right:frame>=16};
    for(let i=0;i<8;i++)stepCircuitRun(run,controls,1/60);
    view.draw(run);const before=read();await presented();const after=read();minimum=Math.min(minimum,after);maxLostPixels=Math.max(maxLostPixels,Math.abs(before-after));
   }
   // A changing stage size clears the drawing buffer. The ResizeObserver must
   // redraw immediately, including while there is no animation loop (paused).
   for(const width of [404,400,408,400]){stage.style.width=width+'px';await presented();minimum=Math.min(minimum,read());}
   results.push({course:course.id,retained:gl.getContextAttributes()?.preserveDrawingBuffer,minimum,maxLostPixels,error:gl.getError()});
   view.dispose();stage.remove();
  }
  return results;
 });
 await test.info().attach('frame-retention.json',{body:JSON.stringify(result,null,2),contentType:'application/json'});
 for(const row of result){expect(row.retained,row.course).toBe(true);expect(row.minimum,row.course).toBeGreaterThan(100000);expect(row.maxLostPixels,row.course).toBe(0);expect(row.error,row.course).toBe(0);}
});
test('endless bike retains its complete frame when the browser repaints without a new simulation frame',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:700,height:700});await page.addInitScript(()=>localStorage.setItem('jacktools-racer-vehicle-v1','future-bike'));
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:60000});
 const result=await page.locator('#race-canvas').evaluate(async el=>{
  const canvas=el as HTMLCanvasElement,gl=canvas.getContext('webgl2')!;
  await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
  const pixels=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];
  return {retained:gl.getContextAttributes()?.preserveDrawingBuffer,sum,error:gl.getError()};
 });
 expect(result.retained).toBe(true);expect(result.sum).toBeGreaterThan(100000);expect(result.error).toBe(0);
});
