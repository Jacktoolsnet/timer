import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newClassic,startClassic,stepClassic,PLAYER_Z,INVASION_Z} from '../src/lib/classic-invaders-engine.ts';
import {choosePower,collectPower,DOUBLE_SECONDS} from '../src/lib/invaders-powerups.ts';
import {invadersReticleState} from '../src/lib/invaders-reticle.ts';
import {invadersDamageState} from '../src/lib/invaders-damage.ts';
const idle={move:0,fire:false};
function playing(seed=123){const s=newClassic(seed);startClassic(s);s.shields=[];s.march=s.enemyFire=s.ufoDelay=99;return s;}
function advance(s:ReturnType<typeof playing>,seconds:number){for(let i=0;i<Math.round(seconds*60);i++)stepClassic(s,idle,1/60);}
function impact(s:ReturnType<typeof playing>){s.bolts.push({id:s.id++,x:s.x,z:PLAYER_Z-.7,friendly:false});stepClassic(s,idle,1/60);}
test('supply randomness is deterministic and independent of formation and enemy-fire randomness',()=>{
 const a=newClassic(42),b=newClassic(42);assert.equal(a.powerDropAt,b.powerDropAt);assert.ok(a.powerDropAt>=12&&a.powerDropAt<=24);
 const seed=a.seed;for(let i=0;i<10;i++)assert.equal(choosePower(a),choosePower(b));assert.equal(a.seed,seed);
});
test('a defeated enemy drops one supply after the scheduled kill, not on armour damage or every kill',()=>{
 const s=playing();s.kills=s.powerDropAt-1;s.aliens=[{id:1000,row:0,col:0,x:0,z:0,hp:2,value:30},{id:1001,row:0,col:1,x:8,z:0,hp:1,value:30}];
 const shoot=()=>{s.bolts.push({id:s.id++,x:0,z:.9,friendly:true});stepClassic(s,idle,.05);};
 shoot();assert.equal(s.pickups.length,0);assert.equal(s.kills,s.powerDropAt-1);
 shoot();assert.equal(s.pickups.length,1);assert.equal(s.score,30);assert.equal(s.pickups[0].x,0);assert.equal(s.powerDropMade,true);
 s.pickups=[];s.bolts.push({id:s.id++,x:8,z:.9,friendly:true});stepClassic(s,idle,.05);assert.equal(s.pickups.length,0);
});
test('supply selection avoids full-life repairs and already active bonuses when useful alternatives exist',()=>{
 const s=playing();for(let i=0;i<100;i++)assert.notEqual(choosePower(s),'repair');
 s.powerShield=true;s.rapidTime=8;s.laserTime=4;s.splitTime=8;for(let i=0;i<20;i++)assert.equal(choosePower(s),'double');
 s.doubleTime=8;s.lives=2;for(let i=0;i<20;i++)assert.equal(choosePower(s),'repair');
});
test('catching a capsule needs alignment and uses the swept player path without an action key',()=>{
 const s=playing();s.x=-.7;s.pickups=[{id:999,kind:'double',x:0,z:PLAYER_Z-.9}];stepClassic(s,{move:1,fire:false},.05);
 assert.equal(s.powerCollected,1);assert.equal(s.doubleTime,DOUBLE_SECONDS);assert.equal(s.pickups.length,0);assert.equal(s.shots,0);assert.equal(s.score,0);
 const missed=playing();missed.x=10;missed.pickups=[{id:999,kind:'shield',x:-10,z:PLAYER_Z-.9}];advance(missed,1);assert.equal(missed.pickups.length,0);assert.equal(missed.powerCollected,0);assert.equal(missed.score,0);
});
test('capsules phase through intact rock and hostile plasma, but friendly plasma collects them',()=>{
 const s=playing();s.shields=[{id:999,x:0,z:8,hp:2}];s.pickups=[{id:1000,kind:'shield',x:0,z:7.8}];s.bolts=[{id:1001,x:0,z:1,friendly:true},{id:1002,x:0,z:12,friendly:false}];advance(s,.1);assert.equal(s.shields[0].hp,2);assert.equal(s.pickups.length,1);assert.ok(s.pickups[0].z>8);
 const plasma=playing();plasma.pickups=[{id:1000,kind:'double',x:0,z:0}];plasma.bolts=[{id:1001,x:0,z:2,friendly:true},{id:1002,x:0,z:-2,friendly:false}];advance(plasma,.1);assert.equal(plasma.pickups.length,0);assert.equal(plasma.powerCollected,1);assert.ok(plasma.doubleTime>7.8&&plasma.doubleTime<=8);
});
test('double shot fires parallel beams, counts each projectile and caps at three pairs',()=>{
 const s=playing();collectPower(s,'double');stepClassic(s,{move:0,fire:true},1/60);
 assert.equal(s.bolts.length,2);assert.equal(s.shots,2);assert.deepEqual(s.bolts.map(b=>b.x),[-.46,.46]);assert.equal(s.cooldown,.22);
 s.bolts=Array.from({length:6},(_,id)=>({id,x:10,z:0,friendly:true}));s.cooldown=0;assert.equal(invadersReticleState(s).available,0);stepClassic(s,{move:0,fire:true},1/60);assert.equal(s.shots,2);assert.equal(s.bolts.length,6);
 s.bolts.pop();assert.equal(invadersReticleState(s).available,0);s.bolts.pop();assert.equal(invadersReticleState(s).available,1);
});
test('double shot expires, never stacks above eight seconds, and normal firing waits for its three-slot cap',()=>{
 const s=playing();collectPower(s,'double');s.doubleTime=4;collectPower(s,'double');assert.equal(s.doubleTime,8);advance(s,8.1);assert.equal(s.doubleTime,0);
 s.bolts=Array.from({length:4},(_,id)=>({id,x:10,z:0,friendly:true}));stepClassic(s,{move:0,fire:true},1/60);assert.equal(s.shots,0);
 s.bolts=[];stepClassic(s,{move:0,fire:true},1/60);assert.equal(s.shots,1);assert.equal(s.bolts[0].x,s.x);
});
test('one shield absorbs a paired hit without hull damage; later hits cost a life normally',()=>{
 const s=playing();collectPower(s,'shield');s.bolts.push({id:s.id++,x:.3,z:PLAYER_Z-.7,friendly:false});impact(s);
 assert.equal(s.powerShield,false);assert.equal(s.shieldBlocks,1);assert.equal(s.hits,0);assert.equal(s.lives,3);assert.equal(s.respawn,0);assert.ok(s.shieldPulse>0);
 s.bolts=[];advance(s,.5);impact(s);assert.equal(s.lives,2);assert.equal(s.hits,1);
});
test('repair restores one life and one crack stage without erasing cumulative hit statistics or exceeding three lives',()=>{
 const s=playing();s.lives=1;s.hits=2;collectPower(s,'repair');assert.equal(s.lives,2);assert.equal(s.hits,2);assert.equal(s.repairs,1);assert.equal(invadersDamageState(s).level,1);
 collectPower(s,'repair');collectPower(s,'repair');assert.equal(s.lives,3);assert.equal(s.repairs,2);assert.equal(invadersDamageState(s).level,0);
});
test('wave transitions keep shield and unspent double time; picking up remains possible without firing between waves',()=>{
 const s=playing();s.phase='wave-clear';s.waveDelay=1;collectPower(s,'double');s.pickups=[{id:999,kind:'shield',x:0,z:PLAYER_Z-.9}];stepClassic(s,{move:0,fire:true},.05);
 assert.equal(s.powerShield,true);assert.equal(s.doubleTime,8);assert.equal(s.shots,0);advance(s,1);assert.equal(s.wave,2);assert.equal(s.powerDropMade,false);assert.equal(s.powerShield,true);
});
test('shield never prevents invasion and ready/game-over states do not tick bonuses; restart is clean',()=>{
 const s=playing();collectPower(s,'shield');s.aliens=[{...s.aliens[0],x:0,z:INVASION_Z}];s.march=0;stepClassic(s,idle,.05);assert.equal(s.phase,'gameover');assert.equal(s.reason,'invasion');
 collectPower(s,'double');const before=JSON.stringify(s);stepClassic(s,{move:1,fire:true},.05);assert.equal(JSON.stringify(s),before);
 const ready=newClassic();const snapshot=JSON.stringify(ready);stepClassic(ready,idle,.05);assert.equal(JSON.stringify(ready),snapshot);assert.equal(ready.powerShield,false);assert.equal(ready.doubleTime,0);assert.equal(ready.pickups.length,0);assert.equal(ready.repairs,0);
});
