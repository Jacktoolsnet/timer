import {test,expect} from './fixtures';
test('continuous circuit line renders cleanly through hairpins, S bends and the lap seam',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',message=>{if(message.type()==='error'&&/shader|WebGLProgram|VALIDATE_STATUS/i.test(message.text()))errors.push(message.text());});await page.goto('/en/');
 await page.evaluate(async()=>{
  const scenePath='/src/lib/circuit-scene.ts',runPath='/src/lib/circuit-run.ts',coursePath='/src/lib/circuit-course.ts';
  const {createCircuitScene}=await import(scenePath),{createCircuitRun}=await import(runPath),{circuitFrame,CIRCUIT_LENGTH}=await import(coursePath);
  document.body.innerHTML='';document.body.style.cssText='margin:0;background:#080e22';
  const stage=document.createElement('div');stage.id='review-stage';stage.style.cssText=`position:relative;width:${Math.min(1100,innerWidth)}px;height:${Math.min(620,innerHeight)}px`;
  const canvas=document.createElement('canvas');canvas.style.cssText='display:block;width:100%;height:100%';stage.append(canvas);const map=document.createElement('canvas');map.id='circuit-map';map.style.display='none';stage.append(map);document.body.append(stage);
  const scene=createCircuitScene(canvas,stage),run=createCircuitRun();run.cars=[run.player];run.phase='racing';
  (window as any).__ribbonReview={draw(distance:number){run.player.distance=distance;run.player.offset=0;run.player.heading=circuitFrame(distance).heading;run.player.speed=30;scene.draw(run,true);},dispose:()=>scene.dispose(),length:CIRCUIT_LENGTH};
 });
 for(const [name,distance] of [['hairpin',1480],['s-bend',1780],['start-finish',3470]] as const){
  await page.evaluate(s=>(window as any).__ribbonReview.draw(s),distance);await page.locator('#review-stage').screenshot({path:info.outputPath('continuous-line-'+name+'.png')});
 }
 await page.evaluate(()=>(window as any).__ribbonReview.dispose());expect(errors).toEqual([]);
});
