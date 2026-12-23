import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyBarrierAppearance as view} from '../src/lib/robby-barrier-view.ts';

test('laser barriers use red closed, green open and orange warning/occupied protection',()=>{
 assert.deepEqual(view('closed',0),{color:'#ff3049',brightness:1,lasers:true});
 assert.equal(view('open',0).color,'#20ed79');assert.equal(view('open',0).lasers,false);
 for(const phase of ['warning','held'] as const){assert.equal(view(phase,0).color,'#ff9b24');assert.equal(view(phase,0).lasers,false);}
});
test('signal lamps pulse once per simulation second without ever disappearing',()=>{
 for(const phase of ['closed','open','warning','held'] as const){
  assert.equal(view(phase,0).brightness,1);assert.equal(view(phase,.5).brightness,.28);
  assert.equal(view(phase,1).brightness,1);
  for(let t=0;t<10;t+=.037){const a=view(phase,t);assert.ok(a.brightness>=.28&&a.brightness<=1);assert.deepEqual(a,view(phase,t));}
 }
});
test('reduced motion keeps each signal steady in every phase',()=>{
 for(const phase of ['closed','open','warning','held'] as const)for(const t of [0,.5,1,123.4])assert.equal(view(phase,t,true).brightness,1);
});
