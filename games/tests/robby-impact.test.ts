import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyImpactPose,ROBBY_IMPACT_SECONDS} from '../src/lib/robby-impact.ts';

test('stone drops before Robby settles into a persistent cartoon squash',()=>{
 const start=robbyImpactPose(0),contact=robbyImpactPose(.2),end=robbyImpactPose(ROBBY_IMPACT_SECONDS);
 assert.equal(start.drop,0);assert.equal(start.scaleY,1);assert.equal(start.showSparks,false);
 assert.ok(contact.drop>.8);assert.ok(contact.scaleY<1);assert.equal(end.drop,1);
 assert.ok(end.scaleY<.3);assert.ok(end.scaleX>1);assert.equal(end.showSparks,false);
 assert.deepEqual(end,robbyImpactPose(10));assert.deepEqual(start,robbyImpactPose(-1));
});
test('impact shake and sparks are brief, bounded and disabled for reduced motion',()=>{
 assert.equal(robbyImpactPose(.4).showSparks,true);
 for(let t=0;t<2;t+=.01){const p=robbyImpactPose(t);assert.ok(Math.abs(p.shakeX)<=.035);assert.ok(Math.abs(p.shakeY)<=.02);assert.ok(p.scaleY>=.27&&p.scaleY<=1);}
 const reduced=robbyImpactPose(0,true);assert.equal(reduced.drop,1);assert.equal(reduced.shakeX,0);assert.equal(reduced.shakeY,0);assert.equal(reduced.showSparks,false);
 assert.deepEqual(reduced,robbyImpactPose(1,true));
});

test('conveyor impacts squash Robby horizontally in the direction of the crate',()=>{
 for(const dx of [-1,1] as const){
  const start=robbyImpactPose(0,false,dx),end=robbyImpactPose(ROBBY_IMPACT_SECONDS,false,dx);
  assert.equal(start.scaleX,1);assert.equal(start.scaleY,1);
  assert.ok(end.scaleX<.3);assert.ok(end.scaleY>1);assert.equal(Math.sign(end.tilt),dx);
  const reduced=robbyImpactPose(0,true,dx);assert.equal(reduced.scaleX,end.scaleX);assert.equal(reduced.scaleY,end.scaleY);assert.equal(reduced.drop,1);
 }
});
