import {test,expect,type Page} from '@playwright/test';
async function setup(page:Page,reduced:boolean,level=0){
 await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(){return Array.from({length:11},(_,y)=>y===0||y===10?'################':y===5?'#RhhhhhhhhE....#':'#..............#');}\n`});
 });
 await page.route('**/api/v1/games/robby/**',async r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();
  if(path.includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.includes('/preview/'))return r.fulfill({json:{rank:1,entries:[{points:body.points,steps:body.steps,elapsedMs:body.elapsedMs,rank:1,isOwn:true}]}});
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 if(level){await page.locator('#robby-level-open').click();await page.locator(`[data-robby-level="${level}"]`).click();}
 else await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
}
for(const reduced of [false,true])test(`exit portal beams Robby out before publication and level change (${reduced?'reduced motion':'green iris'})`,async({page},info)=>{
 test.setTimeout(240000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await setup(page,reduced);
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await page.evaluate(()=>{
  const node=document.querySelector<HTMLElement>('#robby-shell')!;
  const state=window as typeof window&{__exitStates:string[]};state.__exitStates=[];
  new MutationObserver(()=>state.__exitStates.push(node.dataset.state??'')).observe(node,{attributes:true,attributeFilter:['data-state']});
 });
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await expect(shell).toHaveAttribute('data-phase','won',{timeout:90000});await page.keyboard.up('ArrowRight');
 if(!reduced){
  await expect(shell).toHaveAttribute('data-state','exit-beam');await expect(view).toHaveAttribute('data-exit-beam','dissolving');
  await expect(page.locator('#robby-publish-dialog')).toBeHidden();
  const tick=await shell.getAttribute('data-tick'),moves=await shell.getAttribute('data-moves');
  await page.waitForTimeout(100);await expect(shell).toHaveAttribute('data-tick',tick!);await expect(shell).toHaveAttribute('data-moves',moves!);
 }
 await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await expect(view).toHaveAttribute('data-exit-beam','complete');
 await expect(shell).toHaveAttribute('data-level','1');await expect(shell).toHaveAttribute('data-points','800');
 const states=await page.evaluate(()=>(window as typeof window&{__exitStates:string[]}).__exitStates);
 expect(states.indexOf('exit-beam')).toBeGreaterThanOrEqual(0);expect(states.indexOf('level-complete')).toBeGreaterThan(states.indexOf('exit-beam'));
 await page.locator('#robby-publish-skip').click();await expect(shell).toHaveAttribute('data-level','2',{timeout:30000});
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await expect(view).toHaveAttribute('data-exit-beam','idle');
 await expect(shell).toHaveAttribute('data-moves','0');await expect(page.locator('#robby-canvas')).toHaveCSS('opacity','1');
 await page.locator('#robby-pause').click();expect(errors).toEqual([]);
});
test('pausing the final exit beam preserves its progress and publishes once before the final menu',async({page},info)=>{
 test.skip(info.project.name!=='desktop','State-machine interruption is independent of viewport');test.setTimeout(240000);
 await page.setViewportSize({width:1024,height:700});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await setup(page,false,99);
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');let previews=0;page.on('request',r=>{if(r.url().includes('/robby/preview/'))previews++;});
 // Pause at a deterministic intermediate render, not at a wall-clock timeout.
 await page.evaluate(()=>{
  const view=document.querySelector<HTMLElement>('#robby-view')!,shell=document.querySelector<HTMLElement>('#robby-shell')!;
  const observer=new MutationObserver(()=>{
   if(shell.dataset.state==='exit-beam'&&Number(view.dataset.exitBeamProgress)>.3){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
  });observer.observe(view,{attributes:true,attributeFilter:['data-exit-beam-progress']});
 });
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await expect(shell).toHaveAttribute('data-state','paused',{timeout:90000});await page.keyboard.up('ArrowRight');
 await expect(shell).toHaveAttribute('data-level','100');await expect(page.locator('#robby-publish-dialog')).toBeHidden();expect(previews).toBe(0);
 const progress=await view.getAttribute('data-exit-beam-progress'),tick=await shell.getAttribute('data-tick');
 expect(Number(progress)).toBeGreaterThan(.3);expect(Number(progress)).toBeLessThan(1);
 await page.waitForTimeout(250);await expect(view).toHaveAttribute('data-exit-beam-progress',progress!);await expect(shell).toHaveAttribute('data-tick',tick!);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('green-exit-iris.png'),style:'#robby-overlay {visibility:hidden!important} #robby-view {opacity:1!important}'});
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await expect(view).toHaveAttribute('data-exit-beam','complete');await expect.poll(()=>previews).toBe(1);
 await page.locator('#robby-publish-skip').click();await expect(shell).toHaveAttribute('data-state','won');await expect(shell).toHaveAttribute('data-level','100');
 await expect(page.locator('#robby-canvas')).toHaveCSS('opacity','1');expect(errors).toEqual([]);
});
