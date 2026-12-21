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


test('an ordinary player-fired shot can intercept the moving bonus cruiser in either direction',()=>{
 for(const direction of [-1,1] as const){
  const s=playing();s.march=99;s.enemyFire=99;s.ufoDelay=99;
  s.aliens=[s.aliens[0]];s.aliens[0].x=12;s.ufo={x:-direction*5.4,direction};
  stepClassic(s,{move:0,fire:true},1/60);
  for(let i=0;i<75;i++)stepClassic(s,{move:0,fire:false},1/60);
  assert.equal(s.shots,1);assert.equal(s.ufoKills,1);assert.equal(s.ufo,null);assert.ok(s.score>=100&&s.score<=200);assert.equal(s.kills,0);assert.equal(s.phase,'playing');
 }
});

test('enemy fire retains the firing column while the player dodges and cannot home in',()=>{
 const s=playing();s.x=-10;s.aliens=[{...s.aliens[0],x:6,z:-5}];s.enemyFire=0;
 stepClassic(s,{move:1,fire:false},1/60);
 const shot=s.bolts.find(b=>!b.friendly)!;assert.ok(shot);assert.equal(shot.x,6);
 s.enemyFire=99;let z=shot.z;
 for(let i=0;i<180;i++){
  stepClassic(s,{move:i<90?1:-1,fire:false},1/60);
  const live=s.bolts.find(b=>b.id===shot.id);assert.ok(live);assert.equal(live.x,6);assert.ok(live.z>z);z=live.z;
 }
 assert.equal(s.hits,0);
});

test('cover impact cues are bounded, expire, and do not change shield durability or scores',()=>{
 const s=playing();s.shields=[{id:2000,x:0,z:8,hp:2}];
 for(let i=0;i<60;i++){
  s.shields[0].hp=2;s.bolts=[{id:2001+i,x:0,z:8.4,friendly:true}];stepClassic(s,{move:0,fire:false},1/60);
  assert.equal(s.shields[0].hp,1);assert.ok(s.coverImpacts.length<=16);assert.ok(s.fragments.length<=160);
 }
 assert.equal(s.score,0);assert.equal(s.hits,0);s.bolts=[];
 for(let i=0;i<60;i++)stepClassic(s,{move:0,fire:false},1/60);assert.equal(s.coverImpacts.length,0);
 assert.equal(newClassic().coverImpacts.length,0);
});
