import {WAVE_CLEAR_SECONDS} from '../src/lib/invaders-wave-flow.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newClassic,startClassic,stepClassic,formationInterval,type ClassicRun} from '../src/lib/classic-invaders-engine.ts';
import {invaderRole,invaderModelIndex,invaderCharge,GUNNER_CHARGE_SECONDS,HEAVY_BOLT_SPEED} from '../src/lib/invaders-roles.ts';
const neutral={move:0,fire:false};
const advance=(s:ClassicRun,seconds:number)=>{for(let i=0;i<Math.round(seconds*60);i++)stepClassic(s,neutral,1/60);};
function wave(n:number){const s=newClassic();startClassic(s);for(let i=1;i<n;i++){s.aliens=[];stepClassic(s,neutral,1/60);advance(s,WAVE_CLEAR_SECONDS+.1);}s.shields=[];s.invulnerable=0;s.march=s.enemyFire=s.ufoDelay=99;return s;}
function gunner(){const s=wave(2);s.aliens=[{...s.aliens.find(a=>a.row===1)!,x:0,z:-5}];s.enemyFire=0;return s;}
test('roles unlock gradually without changing formation size, wave points, armour progression or pace',()=>{
 for(const n of [1,2,3]){
  const s=wave(n),roles=s.aliens.map(a=>invaderRole(a,n));assert.equal(s.aliens.length,32);assert.equal(s.aliens.reduce((sum,a)=>sum+a.value,0),560);
  assert.equal(roles.filter(r=>r==='gunner').length,n>=2?8:0);assert.equal(roles.filter(r=>r==='armored').length,n>=3?8:0);
  assert.equal(s.aliens.filter(a=>a.hp===2).length,n>=3?8:0);
  for(const a of s.aliens)assert.equal(a.hp,invaderRole(a,n)==='armored'?2:1);
  const end=formationInterval({...s,aliens:s.aliens.slice(0,1)});assert.ok(Math.abs(end-(.32-(n-1)*.02))<1e-12);
 }
 assert.equal(invaderModelIndex({row:1},2),2);assert.equal(invaderModelIndex({row:0},3),0);
});
test('heavy gunners telegraph before releasing two slow shots on fixed barrel columns',()=>{
 const s=gunner();stepClassic(s,neutral,1/60);assert.equal(s.bolts.length,0);assert.equal(s.aliens[0].charge,GUNNER_CHARGE_SECONDS);
 advance(s,.4);assert.equal(s.bolts.length,0);assert.ok(invaderCharge(s.aliens[0])>.4);advance(s,.5);
 const shots=s.bolts.filter(b=>!b.friendly);assert.equal(shots.length,2);assert.ok(shots.every(b=>b.heavy));assert.deepEqual(shots.map(b=>b.x),[-.34,.34]);
 s.enemyFire=99;const z=shots[0].z;advance(s,.5);assert.ok(Math.abs(shots[0].z-z-HEAVY_BOLT_SPEED*.5)<1e-9);assert.deepEqual(shots.map(b=>b.x),[-.34,.34]);
});
test('destroying a charging gunner cancels its pending volley and awards only its ordinary points',()=>{
 const s=gunner();stepClassic(s,neutral,1/60);const a=s.aliens[0];s.bolts=[{id:9000,x:a.x,z:a.z+.5,friendly:true}];
 stepClassic(s,neutral,1/60);assert.equal(s.kills,1);assert.equal(s.phase,'wave-clear');assert.equal(s.score,100+a.value+200); // prior wave score + this kill and wave-two bonus
 advance(s,1);assert.equal(s.bolts.length,0);
});
test('only the lowest ship of a column can charge or shoot; salvo caps remain bounded',()=>{
 const s=gunner(),heavy=s.aliens[0];s.aliens.push({...heavy,id:9001,row:3,z:-2,hp:1});s.enemyFire=0;stepClassic(s,neutral,1/60);
 assert.equal(heavy.charge,undefined);assert.equal(s.bolts.length,1);assert.equal(s.bolts[0].heavy,undefined);
 heavy.charge=.02;advance(s,.05);assert.equal(heavy.charge,undefined);
 const cap=gunner();stepClassic(cap,neutral,1/60);cap.enemyFire=99;cap.bolts=Array.from({length:6},(_,i)=>({id:9100+i,x:10,z:-10,friendly:false}));advance(cap,1);assert.equal(cap.bolts.length,6);
});
test('armour takes two hits with one score award; scouts and gunners need only one',()=>{
 for(const n of [1,2,3])for(const row of [0,1,3]){
  const s=wave(n),a={...s.aliens.find(a=>a.row===row)!,x:0,z:-5};s.aliens=[a];const before=s.score;
  s.bolts=[{id:9990,x:0,z:-4.5,friendly:true}];stepClassic(s,neutral,1/60);
  if(invaderRole(a,n)==='armored'){assert.equal(s.kills,0);assert.equal(a.hp,1);assert.equal(s.score,before);s.bolts=[{id:9991,x:0,z:-4.5,friendly:true}];stepClassic(s,neutral,1/60);}
  assert.equal(s.kills,1);assert.equal(s.score,before+a.value+n*100);
 }
});

test('paired gunner shots can be intercepted and cannot remove two lives at once',()=>{
 const s=gunner();s.enemyFire=99;s.aliens[0].charge=.001;s.aliens[0].z=14.9;stepClassic(s,neutral,1/60);
 assert.equal(s.bolts.length,2);s.bolts.push({id:9900,x:0,z:16.5,friendly:true});stepClassic(s,neutral,1/60);
 assert.equal(s.bolts.filter(b=>b.heavy).length,1);assert.equal(s.hits,0);
 const hit=gunner();hit.enemyFire=99;hit.bolts=[{id:9910,x:-.34,z:16.3,friendly:false,heavy:true},{id:9911,x:.34,z:16.3,friendly:false,heavy:true}];
 stepClassic(hit,neutral,1/60);assert.equal(hit.lives,2);assert.equal(hit.hits,1);
});
