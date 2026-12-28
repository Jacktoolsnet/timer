import {test,expect} from '@playwright/test';
import {robbyCopy} from '../src/lib/robby-copy';

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.75}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
});
test('energy cell meshes pulse, collect into bounded particles and honour reduced motion',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/robots.txt');
 const result=await page.evaluate(async()=>{
  const scenePath='/src/lib/robby-scene.ts',enginePath='/src/lib/robby-engine.ts';
  const [{createRobbyScene},{newRobby,stepRobby,robbySnapshot}]=await Promise.all([import(scenePath),import(enginePath)]);
  document.body.replaceChildren();document.body.style.margin='0';
  const host=document.createElement('div'),canvas=document.createElement('canvas');host.style.cssText='position:fixed;inset:0;background:#10252d';host.append(canvas);document.body.append(host);
  const state=newRobby(['########','#Rhh..E#','#mmmmmm#','########']),original=robbySnapshot(state),view=createRobbyScene(canvas,host,state);
  const render=view.renderer.render.bind(view.renderer);let rendered:any;view.renderer.render=(scene:any,camera:any)=>{rendered=scene;render(scene,camera);};
  view.draw(state,100,true);
  const cell=rendered.getObjectByName('energy-cell-10'),body=cell.getObjectByName('energy-cell-body');
  const segments=body.children.filter((c:any)=>c.name==='energy-cell-charge');
  const initial={cells:host.dataset.energyCells,segments:segments.length,uniquePaints:new Set(segments.map((s:any)=>s.material)).size,z:body.position.z,halo:cell.getObjectByName('energy-cell-halo').visible};
  view.draw(state,250,true);const pulse=body.position.z;
  const sequence=[2200,2850,3500].map(time=>{
   view.draw(state,time,true);return segments.map((s:any)=>s.material.emissiveIntensity);
  });
  stepRobby(state,'right');const expected=robbySnapshot(state);view.draw(state,3600,true);
  const motes:any[]=[];rendered.traverse((o:any)=>{if(o.name==='energy-pickup-mote')motes.push(o);});
  const picked={visible:cell.visible,cells:host.dataset.energyCells,score:state.score,count:state.hearts,active:motes.filter(p=>p.visible).length,pool:motes.length};
  for(let i=0;i<12;i++)view.draw(state,3650+i*50,true);
  const expired=motes.filter(p=>p.visible).length;
  view.draw(state,4300,false);const snapshot=robbySnapshot(state);
  (window as any).energyFixture={view,state,original,host,motes};
  return {initial,pulse,sequence,picked,expired,snapshot,stable:JSON.stringify(snapshot)===JSON.stringify(expected)};
 });
 expect(result.initial).toMatchObject({cells:'2',segments:3,uniquePaints:3,halo:true});expect(result.pulse).not.toBe(result.initial.z);
 for(const [i,lights] of result.sequence.entries()){
  expect(lights.indexOf(Math.max(...lights))).toBe(i);expect(Math.max(...lights)).toBeGreaterThan(2.7);expect(Math.min(...lights)).toBeLessThan(.1);
 }
 expect(result.picked).toEqual({visible:false,cells:'1',score:100,count:1,active:8,pool:24});expect(result.expired).toBe(0);expect(result.stable).toBe(true);
 for(const [name,time] of [['bottom',2200],['middle',2850],['top',3500]] as const){
  await page.evaluate(time=>{const f=(window as any).energyFixture;f.view.draw(f.original,time,true);},time);
  await page.screenshot({path:info.outputPath('energy-charge-'+name+'.png')});
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 const reduced=await page.evaluate(()=>{
  const f=(window as any).energyFixture;let rendered:any;const render=f.view.renderer.render.bind(f.view.renderer);f.view.renderer.render=(scene:any,camera:any)=>{rendered=scene;render(scene,camera);};
  f.view.draw(f.original,1500,true);const body=rendered.getObjectByName('energy-cell-10').getObjectByName('energy-cell-body');const charges=()=>body.children.filter((c:any)=>c.name==='energy-cell-charge').map((c:any)=>c.material.emissiveIntensity);const a={lift:body.position.z,turn:body.rotation.y,charges:charges()};
  f.view.draw(f.original,2500,true);const b={lift:body.position.z,turn:body.rotation.y,charges:charges()};f.view.dispose();return {a,b};
 });
 expect(reduced.a).toMatchObject({lift:.53,turn:0});expect(new Set(reduced.a.charges).size).toBe(1);expect(reduced.b).toEqual(reduced.a);expect(errors).toEqual([]);
});
test('localized HUD and real first pickup work on desktop and smartphone',async({page},info)=>{
 test.setTimeout(240000);await page.emulateMedia({reducedMotion:'reduce'});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  await expect(page.locator('.robby-cores .robby-sr')).toHaveText(robbyCopy[lang].hearts);
  await expect(page.locator('.robby-cores [data-robby-energy-icon]')).toHaveCount(1);
  await expect(page.locator('#robby-entry-intro')).toHaveText(robbyCopy[lang].description);
  if(await page.locator('#robby-entry').isVisible()){for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();}
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang!=='de')continue;
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
  await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await expect(page.locator('#robby-view')).toHaveAttribute('data-energy-cells','8');
  await page.keyboard.press('ArrowRight');await expect(page.locator('#robby-hearts')).toHaveText('1 / 8');await expect(page.locator('#robby-view')).toHaveAttribute('data-energy-cells','7');await expect(shell).toHaveAttribute('data-points','100');
  await page.locator('#robby-canvas').scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('first-workshop-energy-cells.png')});
 }
 expect(errors).toEqual([]);
});
