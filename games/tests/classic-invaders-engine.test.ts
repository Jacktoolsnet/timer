import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newClassic,startClassic,stepClassic,PLAYER_Z} from '../src/lib/classic-invaders-engine.ts';

function playing(){
 const state=newClassic();startClassic(state);state.march=10;state.enemyFire=10;state.ufoDelay=10;state.shields=[];
 return state;
}
test('classic friendly bolts damage the nearest shield',()=>{
 const s=playing();s.shields=[{id:1000,x:0,z:8,hp:2}];s.bolts=[{id:1001,x:0,z:8.4,friendly:true}];
 stepClassic(s,{move:0,fire:false},.05);
 assert.equal(s.shields[0].hp,1);assert.equal(s.shieldHits,1);assert.equal(s.bolts.length,0);
});
test('classic last alien starts the next-wave delay and awards points',()=>{
 const s=playing();const alien=s.aliens[0];s.aliens=[alien];s.bolts=[{id:1000,x:alien.x,z:alien.z+.5,friendly:true}];
 stepClassic(s,{move:0,fire:false},.05);
 assert.equal(s.kills,1);assert.equal(s.phase,'wave-clear');assert.equal(s.score,alien.value+100);
});
test('classic friendly bolts can hit the UFO',()=>{
 const s=playing();s.ufo={x:0,direction:1};s.bolts=[{id:1000,x:0,z:-21.5,friendly:true}];
 stepClassic(s,{move:0,fire:false},.05);
 assert.equal(s.ufoKills,1);assert.equal(s.ufo,null);assert.ok(s.score>=100);
});
test('classic final player hit stays game over even if no aliens remain',()=>{
 const s=playing();s.lives=1;s.aliens=[];s.bolts=[{id:1000,x:0,z:PLAYER_Z-.2,friendly:false}];
 stepClassic(s,{move:0,fire:false},.05);
 assert.equal(s.hits,1);assert.equal(s.lives,0);assert.equal(s.phase,'gameover');assert.equal(s.reason,'lives');
});
