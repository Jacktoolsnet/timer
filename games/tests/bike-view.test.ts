import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBikeView} from '../src/lib/bike-view.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test('bike lean builds gently with rate-limited 80% head follow and 20% cockpit compensation',()=>{
 const view=createBikeView();let previous=view.update(0,90,2,true);
 assert.equal(previous.lean,0);
 for(let i=1;i<=180;i++){
  const current=view.update(i/60,90,i<90?2:-2,true);
  assert.ok(Math.abs(current.lean-previous.lean)<=1.25/60+1e-10);
  near(current.camera,-current.lean*.8);near(current.cockpit,-current.lean*.2);
  near(current.camera+current.cockpit,-current.lean);
  if(i===90)assert.ok(current.lean>0,'no instantaneous flip from right to left');
  previous=current;
 }
 assert.ok(previous.lean<-.6);
});
test('roll uses simulation time: paused redraws freeze, restarting or selecting a car clears it',()=>{
 const view=createBikeView();view.update(0,80,2,true);const roll=view.update(.2,80,2,true);
 for(let i=0;i<100;i++)assert.deepEqual(view.update(.2,80,-2,true),roll);
 assert.equal(view.update(0,0,0,true).lean,0);
 view.update(.2,80,2,true);assert.equal(view.update(.3,80,2,false).lean,0);
 assert.equal(view.update(.3,80,2,true).lean,0);
});
test('reduced motion keeps gentler cockpit lean; stopping settles upright without overshoot',()=>{
 const view=createBikeView();view.update(0,90,2,true);
 let result=view.update(.2,90,2,true,true);near(result.camera,-result.lean*.16);near(result.cockpit,-result.lean*.04);
 near(result.camera+result.cockpit,-result.lean*.2);
 const start=result.lean;
 for(let i=13;i<=240;i++)result=view.update(i/60,0,2,true);
 assert.ok(result.lean>=0&&result.lean<start/1000);
});
test('unsaturated lean smoothing is frame-rate independent',()=>{
 const simulate=(fps:number)=>{const view=createBikeView();let roll=view.update(0,70,.2,true);for(let i=1;i<=fps;i++)roll=view.update(i/fps,70,.2,true);return roll.lean;};
 near(simulate(30),simulate(120));
});
