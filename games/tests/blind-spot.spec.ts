import {test,expect} from './fixtures';
test('real cockpit renders the mirror warnings, blinks them and keeps them steady for reduced motion',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/en/');
 const onPixels=await page.evaluate(async()=>{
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
   const gl=canvas.getContext('webgl2')!,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,data=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
   const counts={left:0,right:0};for(let y=0;y<h*.45;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];if(r>170&&g>70&&g<210&&b<75&&r>g*1.15)counts[x<w/2?'left':'right']++;}
   return counts;
  },dispose:()=>scene.dispose()};
  return (window as any).__blindSpotReview.draw(0);
 });
 const stage=page.locator('#blind-spot-review');await stage.screenshot({path:info.outputPath('mirror-warning-on.png')});const on=await stage.screenshot();
 expect(onPixels.left).toBeGreaterThan(10);expect(onPixels.right).toBeGreaterThan(10);
 const offPixels=await page.evaluate(()=>(window as any).__blindSpotReview.draw(.3));expect(offPixels.left).toBeLessThan(onPixels.left-10);expect(offPixels.right).toBeLessThan(onPixels.right-10);const off=await stage.screenshot();expect(on.equals(off)).toBe(false);
 await stage.screenshot({path:info.outputPath('mirror-warning-off.png')});
 await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>(window as any).__blindSpotReview.draw(.3));const steady=await stage.screenshot();expect(steady.equals(off)).toBe(false);
 await page.emulateMedia({reducedMotion:'no-preference'});const leftOnly=await page.evaluate(()=>(window as any).__blindSpotReview.draw(0,true,false));expect(leftOnly.left).toBeGreaterThan(10);expect(leftOnly.right).toBeLessThan(5);
 await page.evaluate(()=>(window as any).__blindSpotReview.dispose());expect(errors).toEqual([]);
});
