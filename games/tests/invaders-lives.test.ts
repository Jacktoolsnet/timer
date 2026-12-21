import {test} from 'node:test';
import assert from 'node:assert/strict';
import {invadersLivesState} from '../src/lib/invaders-lives.ts';
import {newClassic,startClassic,stepClassic,PLAYER_Z} from '../src/lib/classic-invaders-engine.ts';
import {collectPower} from '../src/lib/invaders-powerups.ts';
test('shield surrounds only the current, rightmost remaining heart, never an additional life',()=>{
 for(const count of [0,1,2,3])for(const shield of [true,false]){
  const state=invadersLivesState(count,shield);assert.equal(state.length,3);assert.equal(state.filter(s=>s.alive).length,count);assert.equal(state.filter(s=>s.shielded).length,shield&&count>0?1:0);
  assert.equal(state.findIndex(s=>s.shielded),shield&&count>0?count-1:-1);
 }
 for(const input of [-1,NaN,Infinity])assert.equal(invadersLivesState(input,true).some(s=>s.alive||s.shielded),false);
 assert.equal(invadersLivesState(5,true).filter(s=>s.alive).length,3);
});
test('a real shield hit removes only the shield outline, while damage and repair update heart slots',()=>{
 const s=newClassic();startClassic(s);s.shields=[];s.march=s.enemyFire=s.ufoDelay=99;s.lives=2;s.hits=1;collectPower(s,'shield');
 assert.equal(invadersLivesState(s.lives,s.powerShield)[1].shielded,true);
 s.bolts=[{id:s.id++,x:0,z:PLAYER_Z-.7,friendly:false}];stepClassic(s,{move:0,fire:false},.05);
 assert.equal(s.lives,2);assert.equal(invadersLivesState(s.lives,s.powerShield).some(s=>s.shielded),false);
 s.invulnerable=0;s.bolts=[{id:s.id++,x:0,z:PLAYER_Z-.7,friendly:false}];stepClassic(s,{move:0,fire:false},.05);assert.equal(invadersLivesState(s.lives,s.powerShield).filter(s=>s.alive).length,1);
 collectPower(s,'repair');assert.equal(invadersLivesState(s.lives,s.powerShield).filter(s=>s.alive).length,2);
});
test('repair moves an existing shield to the newly current heart, still without stacking protection',()=>{
 const s=newClassic();s.lives=1;s.hits=2;collectPower(s,'shield');assert.equal(invadersLivesState(s.lives,s.powerShield)[0].shielded,true);
 collectPower(s,'repair');const state=invadersLivesState(s.lives,s.powerShield);assert.equal(state[1].shielded,true);assert.equal(state[0].shielded,false);assert.equal(state.filter(slot=>slot.shielded).length,1);assert.equal(s.lives,2);
});
