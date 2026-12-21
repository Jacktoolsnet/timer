import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {newClassic,startClassic,stepClassic,type ClassicRun} from '../src/lib/classic-invaders-engine.ts';
import {WAVE_CLEAR_SECONDS,WAVE_MOODS,waveMood,waveMoodBlend,waveStartCue,summarizeWave} from '../src/lib/invaders-wave-flow.ts';
import {createClassicSpace} from '../src/lib/classic-invaders-space.ts';
import {invadersWaveCopy} from '../src/lib/invaders-wave-copy.ts';
const neutral={move:0,fire:false};
function game(){const s=newClassic();startClassic(s);s.shields=[];s.march=s.enemyFire=s.ufoDelay=999;return s;}
function advance(s:ClassicRun,seconds:number){for(let i=0;i<Math.ceil(seconds/.01);i++)stepClassic(s,neutral,.01);}
test('wave summary is local, zero-safe and includes the ordinary wave bonus without changing score',()=>{
 assert.deepEqual(summarizeWave(2,450,{shots:8,hits:3,intercepted:2,scoreStart:200}),{wave:2,points:250,accuracy:38,intercepted:2,shots:8,hits:3});
 assert.equal(summarizeWave(1,100,{shots:0,hits:0,intercepted:0,scoreStart:0}).accuracy,0);
 const s=game();s.score=200;s.waveStats.scoreStart=200;s.aliens=[];stepClassic(s,neutral,.01);assert.equal(s.score,300);assert.equal(s.waveDelay,WAVE_CLEAR_SECONDS);assert.equal(s.waveSummary?.points,100);
});
test('real shots count damaging armour hits separately from kills, then freeze the completed wave',()=>{
 const s=game();s.aliens=[{id:999,col:0,row:0,x:0,z:14,hp:2,value:30}];
 stepClassic(s,{move:0,fire:true},.05);assert.equal(s.waveStats.shots,1);assert.equal(s.waveStats.hits,1);assert.equal(s.kills,0);
 advance(s,.25);stepClassic(s,{move:0,fire:true},.05);assert.equal(s.waveSummary?.shots,2);assert.equal(s.waveSummary?.hits,2);assert.equal(s.waveSummary?.accuracy,100);assert.equal(s.waveSummary?.points,130);
 const recap=s.waveSummary,before=JSON.stringify(recap);s.pickups=[{id:777,kind:'shield',x:0,z:16.5}];stepClassic(s,{move:1,fire:true},.05);assert.equal(JSON.stringify(recap),before);assert.equal(s.waveStats.shots,2);
 advance(s,WAVE_CLEAR_SECONDS);assert.equal(s.wave,2);assert.equal(s.waveSummary,null);assert.deepEqual(s.waveStats,{shots:0,hits:0,intercepted:0,scoreStart:130});assert.equal(recap?.wave,1);
});
test('interception counts destroyed hostile shots once and does not inflate enemy accuracy',()=>{
 const s=game();s.bolts=[{id:999,x:0,z:0,friendly:true},{id:998,x:0,z:-1,friendly:false},{id:997,x:0,z:0,friendly:true}];
 stepClassic(s,neutral,.01);assert.equal(s.waveStats.intercepted,1);assert.equal(s.waveStats.hits,0);assert.equal(s.score,0);stepClassic(s,neutral,.01);assert.equal(s.waveStats.intercepted,1);
});
test('deflected commander armour, supply and rocks are not enemy hits; bonus ships are',()=>{
 for(const target of ['armour','supply','rock','ufo']){const s=game();s.aliens=[{id:999,col:0,row:0,x:0,z:-18,hp:6,value:30,commander:true}];
  const z=target==='armour'?-17:target==='ufo'?-21:6;
  if(target==='supply')s.pickups=[{id:111,kind:'double',x:0,z:5}];
  if(target==='rock')s.shields=[{id:222,x:0,z:5,hp:2}];
  if(target==='ufo')s.ufo={x:0,direction:1};
  s.bolts=[{id:888,x:0,z,friendly:true}];stepClassic(s,neutral,.05);assert.equal(s.waveStats.hits,target==='ufo'?1:0,target);
 }
});
test('six restrained moods cycle deterministically and blend only in the intermission',()=>{
 assert.equal(new Set(WAVE_MOODS.map(m=>m.id)).size,6);assert.deepEqual(waveMood(1),waveMood(7));assert.equal(waveMoodBlend('playing',0),0);assert.equal(waveMoodBlend('wave-clear',WAVE_CLEAR_SECONDS),0);assert.equal(waveMoodBlend('wave-clear',0),1);assert.equal(waveMoodBlend('wave-clear',1,true),0);
 for(const m of WAVE_MOODS){const sky=new T.Color(m.sky);assert.ok(Math.max(...sky.toArray())<.015,'keep the battlefield dark and readable');}
});
test('lighting crossfades smoothly, keeps geometry cached and never changes gameplay or camera',()=>{
 const s=game(),space=createClassicSpace();space.draw(s);const meshes:T.Object3D[]=[];space.scene.traverse(o=>meshes.push(o));const original=(space.scene.background as T.Color).clone();
 s.phase='wave-clear';s.waveDelay=WAVE_CLEAR_SECONDS/2;const before=JSON.stringify(s);space.draw(s);assert.notDeepEqual(space.scene.background,original);assert.equal(space.scene.userData.moodBlend,.5);assert.equal(JSON.stringify(s),before);
 const midway=(space.scene.background as T.Color).clone();space.draw(s);assert.deepEqual(space.scene.background,midway,'pause repeats the same visual state');
 s.waveDelay=0;space.draw(s);const end=(space.scene.background as T.Color).clone();s.wave=2;s.phase='playing';space.draw(s);assert.deepEqual(space.scene.background,end,'no colour snap on the new wave');
 const after:T.Object3D[]=[];space.scene.traverse(o=>after.push(o));assert.deepEqual(after,meshes);
 s.wave=1;s.phase='wave-clear';s.waveDelay=0;space.draw(s,true);assert.deepEqual(space.scene.background,original,'reduced motion has no animated transition');
});
test('start signatures are short, quiet and varied, with complete four-language recap labels',()=>{
 for(let wave=1;wave<=12;wave++){const cue=waveStartCue(wave);assert.equal(cue.length,3);for(const n of cue){assert.ok(n.volume<=.04&&n.duration<=.3&&n.frequency<1000&&n.delay+n.duration<.6);}assert.ok(cue[0].frequency<cue[2].frequency);}
 assert.notDeepEqual(waveStartCue(1),waveStartCue(2));assert.deepEqual(waveStartCue(1),waveStartCue(7));
 for(const copy of Object.values(invadersWaveCopy))for(const value of Object.values(copy))assert.ok(value.length>0);
});
