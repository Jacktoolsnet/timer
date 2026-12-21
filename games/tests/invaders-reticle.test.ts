import {test} from 'node:test';
import assert from 'node:assert/strict';
import {invadersReticleState} from '../src/lib/invaders-reticle.ts';
import {newClassic} from '../src/lib/classic-invaders-engine.ts';
test('gun sight starts with three available capacitors and full charge',()=>{
 assert.deepEqual(invadersReticleState(newClassic()),{charge:1,available:3,state:'ready'});
});
test('ion charge arc follows the real 220 ms cooldown, not a decorative timer',()=>{
 const s=newClassic();s.cooldown=.22;assert.equal(invadersReticleState(s).charge,0);assert.equal(invadersReticleState(s).state,'cycling');s.cooldown=.11;assert.equal(invadersReticleState(s).charge,.5);s.cooldown=0;assert.equal(invadersReticleState(s).state,'ready');
});
test('only friendly projectiles consume slots; a charged weapon can still be blocked by three active shots',()=>{
 const s=newClassic();s.bolts=Array.from({length:3},(_,id)=>({id,x:0,z:0,friendly:true}));s.bolts.push({id:9,x:0,z:1,friendly:false});
 assert.deepEqual(invadersReticleState(s),{charge:1,available:0,state:'blocked'});s.bolts.shift();assert.equal(invadersReticleState(s).available,1);assert.equal(invadersReticleState(s).state,'ready');
});
test('respawn overrides charge indication; no negative counts or overfilled arc',()=>{
 const s=newClassic();s.respawn=.7;assert.equal(invadersReticleState(s).state,'respawn');s.cooldown=1;assert.equal(invadersReticleState(s).charge,0);s.cooldown=-1;assert.equal(invadersReticleState(s).charge,1);
 s.bolts=Array.from({length:5},(_,id)=>({id,x:0,z:0,friendly:true}));assert.equal(invadersReticleState(s).available,0);
});
test('HUD telemetry never modifies simulation, projectiles or score',()=>{
 const s=newClassic(),before=JSON.stringify(s);invadersReticleState(s);assert.equal(JSON.stringify(s),before);
});
