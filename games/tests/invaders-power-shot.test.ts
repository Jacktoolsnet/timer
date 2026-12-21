import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newClassic,startClassic,stepClassic,PLAYER_Z} from '../src/lib/classic-invaders-engine.ts';
import type {PowerKind} from '../src/lib/invaders-powerups.ts';
const idle={move:0,fire:false};
function playing(kind:PowerKind='double',z=-12){const s=newClassic();startClassic(s);s.shields=[];s.march=s.enemyFire=s.ufoDelay=99;s.powerDropMade=true;s.pickups=[{id:9000,kind,x:0,z}];return s;}
test('all three bonuses activate immediately when a friendly beam meets a distant moving capsule',()=>{
 for(const kind of ['double','shield','repair'] as const){
  const s=playing(kind);s.x=12;s.lives=2;s.hits=1;s.bolts=[{id:s.id++,x:0,z:-10.5,friendly:true}];const {score,kills,shots}=s;stepClassic(s,idle,.05);
  assert.equal(s.powerCollected,1);assert.equal(s.lastPower,kind);assert.equal(s.pickups.length,0);assert.equal(s.bolts.length,0);assert.equal(s.score,score);assert.equal(s.kills,kills);assert.equal(s.shots,shots);assert.equal(s.time,.05);
  if(kind==='double')assert.equal(s.doubleTime,8);if(kind==='shield'){assert.equal(s.powerShield,true);assert.equal(s.lives,2);}if(kind==='repair'){assert.equal(s.lives,3);assert.equal(s.repairs,1);}
 }
});
test('the actual turret can collect a capsule by firing long before it arrives at the player rail',()=>{
 const s=playing('shield',-6);for(let i=0;i<60&&!s.powerCollected;i++)stepClassic(s,{move:0,fire:true},1/60);
 assert.equal(s.powerCollected,1);assert.ok(s.time<.6);assert.ok(-6+7.5*s.time<0);assert.equal(s.powerShield,true);assert.equal(s.score,0);assert.ok(s.shots>0);
});
test('swept collection catches crossings even when neither endpoint overlaps the capsule',()=>{
 const s=playing('shield',0);s.bolts=[{id:s.id++,x:0,z:1.6,friendly:true}];stepClassic(s,idle,.05);assert.equal(s.pickups.length,0);assert.equal(s.powerCollected,1);
});
test('rocks, enemies and hostile-beam interceptions in front of a capsule still block its collection',()=>{
 for(const obstacle of ['rock','enemy','beam'] as const){
  const s=playing('shield',0);s.bolts=[{id:s.id++,x:0,z:2.5,friendly:true}];
  if(obstacle==='rock')s.shields=[{id:999,x:0,z:1.8,hp:2}];
  if(obstacle==='enemy')s.aliens=[{...s.aliens[0],x:0,z:1.8},{...s.aliens[1],x:8}];
  if(obstacle==='beam')s.bolts.push({id:s.id++,x:0,z:1.1,friendly:false});
  stepClassic(s,idle,.05);assert.equal(s.powerCollected,0,obstacle);assert.equal(s.pickups.length,1,obstacle);assert.equal(s.powerShield,false,obstacle);
 }
});
test('a capsule consumes the hitting beam, protecting an enemy behind it from the same shot',()=>{
 const s=playing('shield',0);s.aliens=[{...s.aliens[0],x:0,z:-1}];s.bolts=[{id:s.id++,x:0,z:1.2,friendly:true}];stepClassic(s,idle,.05);
 assert.equal(s.powerCollected,1);assert.equal(s.aliens[0].hp,1);assert.equal(s.kills,0);assert.equal(s.score,0);assert.equal(s.bolts.length,0);
});
test('a double-shot pair awards a capsule only once, and the spare beam remains available',()=>{
 const s=playing('repair',0);s.lives=1;s.hits=2;s.bolts=[{id:s.id++,x:-.46,z:1.3,friendly:true},{id:s.id++,x:.46,z:1.3,friendly:true}];stepClassic(s,idle,.05);
 assert.equal(s.repairs,1);assert.equal(s.lives,2);assert.equal(s.powerCollected,1);assert.equal(s.pickups.length,0);assert.equal(s.bolts.length,1);
});
test('hostile shots do not collect or destroy capsules; off-column friendly shots do not collect',()=>{
 for(const friendly of [false,true]){const s=playing('shield',0);s.bolts=[{id:s.id++,x:friendly?2:0,z:friendly?1.2:-1.2,friendly}];stepClassic(s,idle,.05);assert.equal(s.powerCollected,0);assert.equal(s.pickups.length,1);}
});
test('contact and shot rewards cannot double collect a capsule at the turret',()=>{
 const s=playing('repair',PLAYER_Z-.8);s.lives=1;s.hits=2;s.bolts=[{id:s.id++,x:0,z:PLAYER_Z-.6,friendly:true}];stepClassic(s,idle,.05);assert.equal(s.powerCollected,1);assert.equal(s.repairs,1);assert.equal(s.lives,2);assert.equal(s.pickups.length,0);
});
test('a fatal earlier event does not grant a later distant capsule reward',()=>{
 const s=playing('repair',0);s.lives=1;s.hits=2;s.bolts=[{id:s.id++,x:0,z:2.2,friendly:true},{id:s.id++,x:0,z:PLAYER_Z-.2,friendly:false}];stepClassic(s,idle,.05);assert.equal(s.phase,'gameover');assert.equal(s.powerCollected,0);assert.equal(s.lives,0);
});
