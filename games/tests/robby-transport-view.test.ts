import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyTransportPose,ROBBY_TRANSPORT_SECONDS} from '../src/lib/robby-transport-view.ts';
test('transport dissolves at the source, then materializes at the destination',()=>{
 assert.deepEqual(robbyTransportPose(-1),robbyTransportPose(0));
 assert.equal(robbyTransportPose(0).side,'from');assert.equal(robbyTransportPose(0).opacity,1);
 assert.equal(robbyTransportPose(.15).opacity,.5);assert.equal(robbyTransportPose(.15).energy,1);
 assert.equal(robbyTransportPose(.32).opacity,0);assert.equal(robbyTransportPose(.32).energy,0);
 assert.equal(robbyTransportPose(.36).side,'to');assert.equal(robbyTransportPose(.36).opacity,0);
 assert.ok(Math.abs(robbyTransportPose(.54).opacity-.5)<1e-10);
 const end=robbyTransportPose(ROBBY_TRANSPORT_SECONDS);assert.equal(end.done,true);assert.equal(end.opacity,1);assert.equal(end.energy,0);
 assert.deepEqual(end,robbyTransportPose(10));assert.deepEqual(end,robbyTransportPose(Infinity));
});
test('transport opacity is bounded and monotonic on either end; no repeated flashes',()=>{
 let out=1,arrival=0;
 for(let t=0;t<ROBBY_TRANSPORT_SECONDS;t+=.005){
  const p=robbyTransportPose(t);assert.ok(p.opacity>=0&&p.opacity<=1);assert.ok(p.energy>=0&&p.energy<=1);
  if(p.side==='from'){assert.ok(p.opacity<=out);out=p.opacity;}
  else{assert.ok(p.opacity>=arrival);arrival=p.opacity;}
 }
});
test('reduced motion skips the transport animation and always shows the destination',()=>{
 for(const t of [0,.15,.32,.54,10]){
  const p=robbyTransportPose(t,true);assert.equal(p.done,true);assert.equal(p.side,'to');assert.equal(p.opacity,1);assert.equal(p.energy,0);
 }
});
