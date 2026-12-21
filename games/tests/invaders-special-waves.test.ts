import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {newClassic,stepClassic,formationInterval,type ClassicRun} from '../src/lib/classic-invaders-engine.ts';
import {specialWave,COMMAND_HP,commandCoreHit} from '../src/lib/invaders-special-waves.ts';
import {createInvaderModels} from '../src/lib/classic-invader-models.ts';
import {invaderModelIndex} from '../src/lib/invaders-roles.ts';
function wave(n:number){const s=newClassic();s.wave=n-1;s.phase='wave-clear';s.waveDelay=.001;stepClassic(s,{move:0,fire:false},.01);s.shields=[];s.enemyFire=999;s.ufoDelay=999;return s;}
function shoot(s:ClassicRun,x:number){const a=s.aliens[0];s.bolts=[{id:s.id++,x,z:a.z+1,friendly:true}];s.march=999;stepClassic(s,{move:0,fire:false},.05);}
test('special waves leave the first three intact and command waves take priority',()=>{
 assert.deepEqual(Array.from({length:12},(_,i)=>specialWave(i+1)),['classic','classic','classic','pincer','classic','command','classic','pincer','classic','classic','classic','command']);
 for(let n=1;n<=24;n++){const s=wave(n);assert.equal(s.aliens.length,32);assert.equal(s.aliens.reduce((sum,a)=>sum+a.value,0),560);assert.equal(s.aliens.filter(a=>a.commander).length,n%6===0?1:0);}
});
test('pincer wings oppose each other, preserve columns and spacing, descend only at outer turnaround',()=>{
 const s=wave(4),before=s.aliens.map(a=>a.x);s.direction=1;s.march=0;stepClassic(s,{move:0,fire:false},.01);
 assert.equal(s.aliens[0].x,before[0]+.9);assert.equal(s.aliens[7].x,before[7]-.9);
 const depth=s.aliens[0].z;
 for(let i=0;i<80;i++){
  const old=s.aliens[0].z,offset=s.formationOffset;s.march=0;stepClassic(s,{move:0,fire:false},.01);
  if(s.aliens[0].z>old)assert.ok(offset<0,'only the outer turnaround descends');
  for(let col=0;col<8;col++)assert.equal(new Set(s.aliens.filter(a=>a.col===col).map(a=>a.x)).size,1);
  const front=s.aliens.filter(a=>a.row===3);for(let col=1;col<8;col++)assert.ok(front[col].x-front[col-1].x>2.9);
  assert.ok(s.aliens.every(a=>Math.abs(a.x)<=14.9));
 }
 assert.ok(s.aliens[0].z>depth);
});
test('pincer still reverses and descends after outer ships are destroyed, without a speed multiplier',()=>{
 const s=wave(8);s.aliens=s.aliens.filter(a=>a.col===3);const initial=s.aliens[0].z;
 for(let i=0;i<35;i++){s.march=0;stepClassic(s,{move:0,fire:false},.01);}
 assert.ok(s.aliens[0].z>initial);assert.equal(formationInterval(s),formationInterval({...s,wave:8}));
});
test('command armour consumes a central shot; either exposed reactor takes damage; six hits yield one ordinary kill',()=>{
 const s=wave(6),a=s.aliens.find(a=>a.commander)!;s.aliens=[a];assert.equal(a.hp,COMMAND_HP);assert.equal(invaderModelIndex(a,6),5);
 shoot(s,a.x);assert.equal(a.hp,6);assert.equal(s.bolts.length,0);assert.ok(s.fragments.some(f=>f.color==='gold'));
 for(let i=0;i<6;i++)shoot(s,a.x+(i%2?.82:-.82));
 assert.equal(s.kills,1);assert.equal(s.score,30+600);assert.equal(s.phase,'wave-clear');
});
test('cover and ships beneath the command ship still block shots at its cores',()=>{
 const s=wave(6),a=s.aliens.find(a=>a.commander)!;s.aliens=[a,{id:s.id++,row:3,col:a.col,x:a.x,z:a.z+3,hp:1,value:10}];
 s.bolts=[{id:s.id++,x:a.x+.82,z:a.z+4,friendly:true}];s.march=999;stepClassic(s,{move:0,fire:false},.05);assert.equal(a.hp,6);assert.equal(s.kills,1);
 s.shields=[{id:s.id++,x:a.x+.82,z:a.z+1,hp:2}];shoot(s,a.x+.82);assert.equal(a.hp,6);assert.equal(s.shields[0].hp,1);
});
test('commander uses a telegraphed, interceptable paired attack, cancelled by its destruction',()=>{
 const s=wave(6),a=s.aliens.find(a=>a.commander)!;s.aliens=[a];s.enemyFire=0;s.march=999;stepClassic(s,{move:0,fire:false},.01);assert.ok(a.charge);assert.equal(s.bolts.length,0);
 s.enemyFire=999;for(let i=0;i<18;i++)stepClassic(s,{move:0,fire:false},.05);
 assert.equal(s.bolts.length,2);assert.ok(s.bolts.every(b=>b.heavy&&!b.friendly&&b.launch?.alienId===a.id));
 a.charge=.01;a.hp=0;s.bolts=[];stepClassic(s,{move:0,fire:false},.02);assert.equal(s.bolts.length,0);
});
test('commander has a distinct larger opaque model and both reactor faces are visible from below',()=>{
 const models=createInvaderModels(),scene=new T.Scene(),ship=models.create(scene,5);scene.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(ship.group).getSize(new T.Vector3());assert.ok(bounds.x>3&&bounds.x<3.4&&bounds.z>3.4&&bounds.z<3.7);
 for(const side of [-1,1]){const source=new T.Vector3(side*.82,12,0),ray=new T.Raycaster(source,new T.Vector3(0,-1,0));const hit=ray.intersectObject(ship.group,true)[0];assert.equal(hit.object.name,'invader-sensors');assert.ok(commandCoreHit(side*.82,0));}
 assert.equal(commandCoreHit(0,0),false);
 ship.group.traverse(o=>{if(o instanceof T.Mesh)assert.equal((o.material as T.Material).transparent,false);});
});
