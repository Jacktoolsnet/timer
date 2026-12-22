import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyLevelFade} from '../src/lib/robby-level-transition.ts';

test('workshop dissolve fades the old board completely out before revealing the new one',()=>{
 assert.deepEqual(robbyLevelFade(0,'out'),{opacity:1,done:false});assert.deepEqual(robbyLevelFade(.32,'out'),{opacity:0,done:true});
 assert.deepEqual(robbyLevelFade(0,'in'),{opacity:0,done:false});assert.deepEqual(robbyLevelFade(.8,'in'),{opacity:1,done:true});
 for(const phase of ['out','in'] as const){
  let previous=phase==='out'?1:0;
  for(let i=0;i<100;i++){const {opacity}=robbyLevelFade(i*.02,phase);assert.ok(opacity>=0&&opacity<=1);assert.ok(phase==='out'?opacity<=previous:opacity>=previous);previous=opacity;}
 }
});
test('reduced motion is a brief dissolve, with no position, scale or rotation effects',()=>{
 for(const phase of ['out','in'] as const){assert.equal(robbyLevelFade(.16,phase,true).done,true);assert.equal(robbyLevelFade(.08,phase,true).opacity,.5);}
});
test('fade progress is bounded and deterministic for invalid or stale frame times',()=>{
 for(const time of [-100,NaN,Infinity,-Infinity])for(const phase of ['out','in'] as const){assert.deepEqual(robbyLevelFade(time,phase),robbyLevelFade(0,phase));}
 assert.equal(robbyLevelFade(500,'in').opacity,1);assert.equal(robbyLevelFade(500,'out').opacity,0);
});
