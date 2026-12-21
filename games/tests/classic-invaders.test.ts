import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newClassic,startClassic,stepClassic,formationInterval,MIN_FORMATION_INTERVAL,rectHit,PLAYER_LIMIT,PLAYER_Z,INVASION_Z,type ClassicRun,type ClassicInput} from '../src/lib/classic-invaders-engine.ts';
const neutral={move:0,fire:false};
function advance(s:ClassicRun,seconds:number,input:ClassicInput=neutral){for(let i=0;i<Math.ceil(seconds*60);i++)stepClassic(s,input,1/60);}
function game(){const s=newClassic();startClassic(s);return s;}
test('classic starts with a deterministic 4×8 formation, four voxel shelters, three lives',()=>{const s=newClassic();assert.deepEqual(s,newClassic());assert.equal(s.aliens.length,32);assert.equal(new Set(s.aliens.map(a=>a.row)).size,4);assert.equal(new Set(s.aliens.map(a=>a.col)).size,8);assert.equal(s.shields.length,184);assert.equal(s.lives,3);advance(s,5,{move:1,fire:true});assert.equal(s.time,0);assert.equal(s.shots,0);});
test('movement is direct, bounded, and invalid input/time cannot corrupt a run',()=>{const s=game();advance(s,2,{move:1,fire:false});assert.equal(s.x,PLAYER_LIMIT);advance(s,4,{move:-1,fire:false});assert.equal(s.x,-PLAYER_LIMIT);const x=s.x,time=s.time;stepClassic(s,neutral,NaN);stepClassic(s,neutral,-1);assert.equal(s.time,time);stepClassic(s,{move:Infinity,fire:false},.01);assert.equal(s.x,x);assert.ok(Number.isFinite(s.x));});
test('the entire formation reverses and descends together at either edge',()=>{const s=game();for(const a of s.aliens)a.x+=2.9;s.march=0;const z=s.aliens.map(a=>a.z);stepClassic(s,neutral,.01);assert.equal(s.direction,-1);assert.equal(s.drops,1);s.aliens.forEach((a,i)=>assert.ok(Math.abs(a.z-z[i]-1.35)<1e-8));});
test('last attackers and later waves have a faster marching rhythm',()=>{const s=game(),full=formationInterval(s);s.aliens=s.aliens.slice(0,4);const few=formationInterval(s);s.aliens=s.aliens.slice(0,1);assert.ok(formationInterval(s)<few&&few<full);s.aliens=newClassic().aliens;s.wave=5;assert.ok(formationInterval(s)<full);});
test('enemy fire originates only from the lowest surviving enemy of a column',()=>{const s=game();s.enemyFire=0;s.march=99;stepClassic(s,neutral,.01);const shot=s.bolts.find(b=>!b.friendly)!;assert.ok(shot);const column=s.aliens.filter(a=>a.x===shot.x);assert.ok(Math.abs(shot.z-Math.max(...column.map(a=>a.z))-1)<.2);});
test('held firing has a cooldown and a maximum of three allied bolts in flight',()=>{const s=game();s.shields=[];for(let i=0;i<180;i++){stepClassic(s,{move:0,fire:true},1/60);assert.ok(s.bolts.filter(b=>b.friendly).length<=3);}assert.ok(s.shots>=4&&s.shots<=14);});
test('continuous nearest-hit collisions erode cover before enemies on both sides',()=>{assert.equal(rectHit(0,10,0,-10,0,0,1,1),.45);assert.equal(rectHit(3,10,3,-10,0,0,1,1),null);const s=game();s.march=99;s.shields=[{id:1,x:0,z:5,hp:2},{id:2,x:.43,z:5,hp:2}];s.bolts=[{id:1,x:0,z:5.7,friendly:true}];stepClassic(s,neutral,.05);assert.equal(s.shields[0].hp,1);assert.equal(s.shieldHits,1);s.bolts=[{id:2,x:0,z:4.7,friendly:false}];stepClassic(s,neutral,.05);assert.ok(s.shields[0].hp<=0);assert.equal(s.shields[1].hp,1);});
test('a kill scores once, even with multiple bolts crossing the same target',()=>{const s=game();s.march=99;s.shields=[];const a=s.aliens[0];s.bolts=[{id:1,x:a.x,z:a.z+.9,friendly:true},{id:2,x:a.x,z:a.z+1,friendly:true}];stepClassic(s,neutral,.05);assert.equal(s.kills,1);assert.equal(s.score,a.value);assert.equal(s.aliens.length,31);});
test('hits cost one life and grant temporary protection; the third hit ends the run',()=>{const s=game();s.shields=[];s.march=99;for(let i=0;i<3;i++){s.invulnerable=0;s.respawn=0;s.bolts=[{id:1,x:s.x,z:PLAYER_Z-.85,friendly:false},{id:2,x:s.x,z:PLAYER_Z-.8,friendly:false}];stepClassic(s,neutral,.05);assert.equal(s.lives,2-i);assert.equal(s.hits,i+1);assert.ok(s.invulnerable>0);}assert.equal(s.phase,'gameover');assert.equal(s.reason,'lives');const time=s.time;advance(s,2);assert.equal(s.time,time);});
test('reaching the defence line ends the run regardless of remaining lives',()=>{const s=game();s.aliens[0].z=INVASION_Z;s.march=0;stepClassic(s,neutral,.01);assert.equal(s.phase,'gameover');assert.equal(s.reason,'invasion');assert.equal(s.lives,3);});
test('clearing a wave grants a bonus and preserves cover damage, score and lives',()=>{const s=game();s.shields[0].hp=0;s.lives=2;s.score=250;s.aliens=[];stepClassic(s,neutral,.01);assert.equal(s.phase,'wave-clear');assert.equal(s.score,350);const cover=s.shields,x=s.x;advance(s,1,{move:1,fire:true});assert.ok(s.x>x,'movement remains available to catch a supply between waves');assert.equal(s.shots,0);advance(s,1.3);assert.equal(s.phase,'playing');assert.equal(s.wave,2);assert.equal(s.aliens.length,32);assert.equal(s.shields,cover);assert.equal(s.shields[0].hp,0);assert.equal(s.lives,2);});
test('bonus cruiser can be hit and its score is bounded',()=>{const s=game();s.march=99;s.shields=[];s.ufo={x:0,direction:1};s.bolts=[{id:1,x:0,z:-21,friendly:true}];stepClassic(s,neutral,.05);assert.equal(s.ufoKills,1);assert.equal(s.ufo,null);assert.ok(s.score>=100&&s.score<=200);});
test('unattended play loses and projectile/debris pools remain bounded',()=>{const s=game();advance(s,180);assert.equal(s.phase,'gameover');assert.ok(s.bolts.length<=20);assert.ok(s.fragments.length<=160);});
test('ordinary horizontal pursuit and held fire can clear a wave without teleporting',()=>{const s=game();for(let i=0;i<60*150&&s.wave===1&&s.phase!=='gameover';i++){const a=[...s.aliens].sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x)||b.z-a.z)[0];stepClassic(s,{move:a?Math.max(-1,Math.min(1,(a.x-s.x)*.8)):0,fire:true},1/60);}assert.equal(s.wave,2);assert.ok(s.kills>=32);assert.ok(s.lives>0);});


test('wave three and later retain a readable end-of-wave marching ceiling',()=>{
 for(const wave of [1,2,3,5,10,100,4000]){
  const s=game();s.wave=wave;
  let previous=Infinity;
  for(let count=32;count>=1;count--){
   s.aliens=newClassic().aliens.slice(0,count);
   const interval=formationInterval(s);
   assert.ok(interval>=MIN_FORMATION_INTERVAL);
   assert.ok(interval<=previous+1e-12);previous=interval;
  }
  s.aliens=newClassic().aliens;
  assert.ok(Math.abs(formationInterval(s)-Math.max(.32-Math.min(4,wave-1)*.02,.575/(1+(wave-1)*.12)))<1e-12);
 }
 const s=game();s.wave=3;s.aliens=s.aliens.slice(0,1);
 assert.ok(Math.abs(formationInterval(s)-.28)<1e-12);
});
test('the last wave-three opponent no longer gains larger lateral jumps',()=>{
 const s=game();s.wave=3;s.aliens=[{...s.aliens[0],x:0}];s.march=0;s.enemyFire=s.ufoDelay=99;s.shields=[];
 let lastX=0;
 for(let i=0;i<60;i++){
  stepClassic(s,neutral,1/60);
  assert.ok(Math.abs(s.aliens[0].x-lastX)<=.90000001);lastX=s.aliens[0].x;
 }
 assert.ok(s.beat<=4);assert.ok(Math.abs(lastX)<=2.8800001);
});
test('the armoured final opponents of wave three remain hittable by ordinary pursuit and held fire',()=>{
 const s=game();s.wave=3;s.aliens=s.aliens.slice(0,3).map((a,i)=>({...a,x:(i-1)*3.4,hp:2}));
 s.shields=[];s.march=0;s.enemyFire=s.ufoDelay=99;s.invulnerable=99;
 for(let i=0;i<60*30&&s.phase==='playing';i++){
  const a=[...s.aliens].sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
  stepClassic(s,{move:a?Math.max(-1,Math.min(1,(a.x-s.x)*.8)):0,fire:true},1/60);
 }
 assert.equal(s.kills,3);assert.equal(s.phase,'wave-clear');assert.ok(s.shots>=6);
});


test('waves two and three allow deliberate aiming against the final six opponents',()=>{
 for(const wave of [1,2,3]){
  let previous=Infinity;
  for(const count of [6,5,4,3,2,1]){
   const s=game();s.wave=wave;s.aliens=s.aliens.slice(0,count);
   const interval=formationInterval(s);assert.ok(interval>=.28-1e-12);assert.ok(interval<=previous);previous=interval;
   assert.ok(.72/interval<2.6,'final opponents must remain well below the previous five units/second');
  }
 }
 const s=game();s.aliens=s.aliens.slice(0,1);
 s.wave=1;assert.ok(Math.abs(formationInterval(s)-.32)<1e-12);
 s.wave=2;assert.ok(Math.abs(formationInterval(s)-.30)<1e-12);
 s.wave=3;assert.ok(Math.abs(formationInterval(s)-.28)<1e-12);
 s.wave=5;assert.ok(Math.abs(formationInterval(s)-MIN_FORMATION_INTERVAL)<1e-12);
});
