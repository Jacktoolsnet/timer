import {test} from 'node:test';
import assert from 'node:assert/strict';
import {invadersDamageState,DAMAGE_END_DELAY,REDUCED_DAMAGE_END_DELAY} from '../src/lib/invaders-damage.ts';
import {newClassic} from '../src/lib/classic-invaders-engine.ts';
test('canopy starts intact and each registered life loss reveals another fracture stage',()=>{
 const s=newClassic();assert.deepEqual(invadersDamageState(s),{level:0,shattered:false});s.phase='playing';
 for(const hits of [1,2]){s.hits=hits;s.lives=3-hits;assert.deepEqual(invadersDamageState(s),{level:hits,shattered:false});}
 s.hits=3;s.lives=0;s.phase='gameover';assert.deepEqual(invadersDamageState(s),{level:3,shattered:true});
});
test('pause, invulnerability and wave changes never repair the canopy; new runs do',()=>{
 const s=newClassic();s.hits=2;s.phase='playing';s.invulnerable=2.2;assert.equal(invadersDamageState(s).level,2);s.phase='wave-clear';s.wave=4;assert.equal(invadersDamageState(s).level,2);assert.equal(invadersDamageState(newClassic()).level,0);
});
test('an invasion defeat also breaks the canopy without altering the real hit count',()=>{
 const s=newClassic();s.phase='gameover';s.reason='invasion';const before=JSON.stringify(s);assert.deepEqual(invadersDamageState(s),{level:3,shattered:true});assert.equal(JSON.stringify(s),before);assert.equal(s.hits,0);
});
test('effects have bounded stages and a short, reduced-motion-aware result delay',()=>{
 assert.equal(invadersDamageState({phase:'playing',hits:-1}).level,0);assert.equal(invadersDamageState({phase:'playing',hits:99}).level,3);assert.equal(invadersDamageState({phase:'playing',hits:NaN}).level,0);assert.ok(DAMAGE_END_DELAY>=1000&&DAMAGE_END_DELAY<1500);assert.ok(REDUCED_DAMAGE_END_DELAY<DAMAGE_END_DELAY);
});

import {createInvadersDamage} from '../src/lib/invaders-damage.ts';
test('effects trigger only on new hits, cancel on pause/preferences/disposal and reset on a new mission',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'matchMedia'),listeners=new Set<()=>void>();
 const media={matches:false,addEventListener:(_name:string,fn:()=>void)=>listeners.add(fn),removeEventListener:(_name:string,fn:()=>void)=>listeners.delete(fn)};
 Object.defineProperty(globalThis,'matchMedia',{configurable:true,value:()=>media});
 const animations:{cancelled:boolean;cancel:()=>void;onfinish:(()=>void)|null;frames:Keyframe[];options:KeyframeAnimationOptions}[]=[];
 const node={animate(frames:Keyframe[],options:KeyframeAnimationOptions){const a={cancelled:false,cancel(){this.cancelled=true;},onfinish:null as (()=>void)|null,frames,options};animations.push(a);return a;}};
 const root={dataset:{} as Record<string,string>,querySelector:()=>node,querySelectorAll:()=>Array.from({length:6},()=>node)};
 try{
  const fx=createInvadersDamage(root as unknown as HTMLElement),s=newClassic();fx.draw(s);assert.equal(root.dataset.level,'0');assert.equal(animations.length,0);
  s.hits=1;fx.draw(s);assert.equal(root.dataset.level,'1');assert.equal(animations.length,1);fx.draw(s);assert.equal(animations.length,1);fx.stopTransient();assert.equal(animations[0].cancelled,true);assert.equal(root.dataset.level,'1');
  s.hits=2;fx.draw(s);assert.equal(root.dataset.level,'2');assert.equal(animations.length,2);
  s.hits=3;s.phase='gameover';fx.draw(s);assert.equal(root.dataset.shattered,'true');assert.equal(animations.length,9);assert.equal(animations[1].cancelled,true);
  const next=newClassic();fx.draw(next);assert.equal(root.dataset.level,'0');assert.equal(root.dataset.shattered,'false');assert.ok(animations.every(a=>a.cancelled));
  media.matches=true;for(const listener of listeners)listener();next.hits=1;fx.draw(next);assert.equal(animations.length,9);assert.equal(root.dataset.level,'1');assert.equal(fx.endDelay,REDUCED_DAMAGE_END_DELAY);
  fx.dispose();assert.equal(listeners.size,0);next.hits=2;fx.draw(next);assert.equal(root.dataset.level,'1');
 }finally{if(previous)Object.defineProperty(globalThis,'matchMedia',previous);else Reflect.deleteProperty(globalThis,'matchMedia');}
});
