import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyExitBeamPose,ROBBY_EXIT_BEAM_SECONDS,ROBBY_EXIT_BEAM_REDUCED_SECONDS} from '../src/lib/robby-exit-beam.ts';
test('exit iris draws Robby inward and dissolves him completely',()=>{
 const start=robbyExitBeamPose(0),middle=robbyExitBeamPose(ROBBY_EXIT_BEAM_SECONDS/2),end=robbyExitBeamPose(ROBBY_EXIT_BEAM_SECONDS);
 assert.equal(start.opacity,1);assert.equal(start.scale,1);assert.equal(start.depth,0);assert.equal(start.done,false);
 assert.equal(middle.opacity,.5);assert.equal(middle.energy,1);assert.ok(middle.scale<1&&middle.scale>.1);assert.ok(middle.depth<0);
 assert.equal(end.opacity,0);assert.equal(end.done,true);assert.equal(end.energy,0);assert.ok(end.radius<middle.radius);assert.ok(end.scale<=.1000001);
 assert.deepEqual(end,robbyExitBeamPose(10));
});
test('exit animation is bounded and monotonic, with safe invalid frame times',()=>{
 let lastOpacity=1,lastScale=1,lastRadius=1;
 for(let t=0;t<1.2;t+=.005){
  const p=robbyExitBeamPose(t);assert.ok(p.opacity>=0&&p.opacity<=lastOpacity);assert.ok(p.scale>0&&p.scale<=lastScale);assert.ok(p.radius>0&&p.radius<=lastRadius);
  assert.ok(p.energy>=0&&p.energy<=1);lastOpacity=p.opacity;lastScale=p.scale;lastRadius=p.radius;
 }
 for(const t of [-1,NaN,Infinity,-Infinity])assert.deepEqual(robbyExitBeamPose(t),robbyExitBeamPose(0));
});
test('reduced motion is a short opacity-only dissolve with no spin, shrink or particle pulse',()=>{
 for(const t of [0,.08,.16,1]){
  const p=robbyExitBeamPose(t,true);assert.equal(p.scale,1);assert.equal(p.depth,0);assert.equal(p.turn,0);assert.equal(p.energy,0);
 }
 assert.equal(robbyExitBeamPose(.08,true).opacity,.5);assert.equal(robbyExitBeamPose(ROBBY_EXIT_BEAM_REDUCED_SECONDS,true).done,true);
});
