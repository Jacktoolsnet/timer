import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createClassicCockpit,cockpitCopy,CLASSIC_COCKPIT_FOV} from '../src/lib/classic-invaders-cockpit.ts';
import {newClassic} from '../src/lib/classic-invaders-engine.ts';

test('detailed cockpit caches single/twin magnetic weapons, recessed telemetry and bounded batched detail',()=>{
 const cockpit=createClassicCockpit(),names:string[]=[],meshes:T.Mesh[]=[];cockpit.scene.traverse(o=>{names.push(o.name);if(o instanceof T.Mesh)meshes.push(o);});
 assert.equal(names.filter(n=>n==='single-ion-cannon').length,1);assert.equal(names.filter(n=>n==='rotary-selector').length,3);assert.ok(names.includes('live-system-display'));assert.ok(names.includes('local-muzzle-plasma'));
 const batches=meshes.filter(o=>o.name.startsWith('cockpit-batch-'));assert.ok(batches.length<=24);let visibleBatches=0;cockpit.scene.traverseVisible(o=>{if(o.name.startsWith('cockpit-batch-'))visibleBatches++;});assert.ok(visibleBatches<=18,'only the raised weapon is drawn');assert.equal(cockpit.twin.visible,false);assert.ok(batches.reduce((n,o)=>n+o.geometry.getAttribute('position').count,0)>10000);assert.ok(meshes.length<36);
 const leds=cockpit.scene.getObjectByName('cockpit-status-leds') as T.InstancedMesh;assert.equal(leds.count,32);assert.ok(leds.instanceColor);assert.equal(cockpit.texture,null);
});
test('capacitor, selectors and muzzle react to actual firing without altering the simulation or camera',()=>{
 const cockpit=createClassicCockpit(),state=newClassic();state.cooldown=.22;const before=JSON.stringify(state);cockpit.draw(state);
 assert.equal(JSON.stringify(state),before);assert.equal(cockpit.scene.userData.charge,0);assert.equal(cockpit.scene.getObjectByName('local-muzzle-plasma')!.visible,true);assert.ok(cockpit.gun.position.z> -2.5);
 state.cooldown=0;state.lives=1;state.wave=3;state.aliens=state.aliens.slice(0,7);cockpit.draw(state);
 assert.equal(cockpit.scene.userData.charge,1);assert.equal(cockpit.scene.userData.wave,3);assert.equal(cockpit.scene.userData.contacts,7);assert.equal(cockpit.gun.position.z,-2.5);assert.equal(cockpit.scene.getObjectByName('local-muzzle-plasma')!.visible,false);
 cockpit.scene.updateMatrixWorld(true);cockpit.scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
});
test('reduced motion suppresses firing flashes, recoil and decorative blinking',()=>{
 const cockpit=createClassicCockpit(),state=newClassic();state.cooldown=.22;cockpit.draw(state,true);
 const leds=cockpit.scene.getObjectByName('cockpit-status-leds') as T.InstancedMesh,before=Array.from(leds.instanceColor!.array);
 state.time=2.3;cockpit.draw(state,true);assert.deepEqual(Array.from(leds.instanceColor!.array),before);assert.equal(cockpit.gun.position.z,-2.5);assert.equal(cockpit.scene.getObjectByName('local-muzzle-plasma')!.visible,false);
});
test('the live canvas refresh is bounded, immediately follows gameplay changes and releases its texture',()=>{
 const context=new Proxy({} as CanvasRenderingContext2D,{get(target,key){return Reflect.get(target,key)??(()=>{});},set(target,key,value){return Reflect.set(target,key,value);}});
 const canvas={width:0,height:0,getContext:()=>context} as unknown as HTMLCanvasElement,cockpit=createClassicCockpit(canvas,'de'),state=newClassic();
 assert.equal(canvas.width,768);assert.equal(canvas.height,352);assert.ok(cockpit.texture);assert.equal(cockpit.texture.colorSpace,T.SRGBColorSpace);cockpit.draw(state);
 const version=cockpit.texture.version;state.time=.03;cockpit.draw(state);assert.equal(cockpit.texture.version,version);state.time=.11;cockpit.draw(state);assert.ok(cockpit.texture.version>version);
 const next=cockpit.texture.version;state.wave=2;cockpit.draw(state);assert.ok(cockpit.texture.version>next);let disposed=false;cockpit.texture.addEventListener('dispose',()=>disposed=true);cockpit.dispose();assert.equal(disposed,true);
});
test('instrument labels are complete in all four portal languages',()=>{
 for(const labels of Object.values(cockpitCopy)){assert.deepEqual(Object.keys(labels),Object.keys(cockpitCopy.en));for(const value of Object.values(labels))assert.ok(value.trim());}
});


test('the recessed display and rotary controls fit inside desktop, portrait and ultrawide viewports',()=>{
 for(const aspect of [1150/780,390/640,2.4]){
  const cockpit=createClassicCockpit(),camera=new T.PerspectiveCamera(62,aspect,.05,30);cockpit.setAspect(aspect);cockpit.scene.updateMatrixWorld(true);camera.updateMatrixWorld();
  const screen=cockpit.scene.getObjectByName('live-system-display') as T.Mesh;
  for(const x of [-.345,.345])for(const y of [-.158,.158]){const p=screen.localToWorld(new T.Vector3(x,y,0)).project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,`the instrument must not be cropped at aspect ${aspect}: ${p.toArray()}`);if(aspect<.8)assert.ok(p.y>-.65,'portrait telemetry stays above the touch controls');}
  cockpit.scene.traverse(o=>{if(o.name==='rotary-selector'){const p=o.getWorldPosition(new T.Vector3()).project(camera);assert.ok(Math.abs(p.x)<.95&&Math.abs(p.y)<.95);}});
 }
});

test('physical console trim does not cover the telemetry and the rear cannon status strip is visible',()=>{
 for(const aspect of [1150/780,390/640]){
  const cockpit=createClassicCockpit();cockpit.setAspect(aspect);cockpit.scene.updateMatrixWorld(true);
  const display=cockpit.scene.getObjectByName('live-system-display')!;
  for(const x of [-.27,-.12,.12,.27])for(const y of [-.12,0,.12]){
   const target=display.localToWorld(new T.Vector3(x,y,0)),hit=new T.Raycaster(new T.Vector3(),target.clone().normalize()).intersectObjects(cockpit.scene.children,true)[0];assert.equal(hit.object.name,'live-system-display','armour, handrails and lamp housings must not obstruct the display');
  }
  const target=cockpit.gun.localToWorld(new T.Vector3(0,.13,.83)),hit=new T.Raycaster(new T.Vector3(),target.clone().normalize()).intersectObjects(cockpit.scene.children,true)[0];assert.equal(hit.object.name,'cockpit-batch-cyan');assert.equal(hit.object.parent?.name,'single-ion-cannon');
 }
});

test('lower turret armour seals tall phone viewports without rebuilding or moving the instruments',()=>{
 const cockpit=createClassicCockpit(),armour=cockpit.scene.getObjectByName('cockpit-lower-armour') as T.Mesh;
 const geometry=armour.geometry,ray=new T.Raycaster();
 for(const [width,height] of [[320,960],[320,740],[393,873],[412,915],[412,823],[448,998],[390,640],[412,915]]){
  const aspect=width/height,camera=new T.PerspectiveCamera(CLASSIC_COCKPIT_FOV,aspect,.05,30);
  cockpit.setAspect(aspect);cockpit.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  assert.equal(armour.geometry,geometry,'resizing reuses the same armour mesh');
  assert.ok(armour.scale.y>=1&&Number.isFinite(armour.scale.y));
  for(const y of [-.999,-.95,-.85,-.75,-.64])for(const x of [-.999,-.8,-.6,-.4,-.2,0,.2,.4,.6,.8,.999]){
   ray.setFromCamera(new T.Vector2(x,y),camera);
   assert.ok(ray.intersectObject(armour,false).length,`no space behind the lower console at ${width}×${height}, ${x}/${y}`);
  }
  const display=cockpit.scene.getObjectByName('live-system-display')!;
  for(const x of [-.27,.27])for(const y of [-.12,.12]){
   const target=display.localToWorld(new T.Vector3(x,y,0));ray.set(new T.Vector3(),target.clone().normalize());
   assert.equal(ray.intersectObjects(cockpit.scene.children,true)[0].object.name,'live-system-display','extended armour never hides telemetry');
  }
 }
});
