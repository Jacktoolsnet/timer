import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {newClassic,startClassic,stepClassic,type ClassicRun} from '../src/lib/classic-invaders-engine.ts';
import {collectPower,choosePower,POWER_KINDS} from '../src/lib/invaders-powerups.ts';
import {createPowerVisuals} from '../src/lib/invaders-power-visuals.ts';
import {invadersPowerCopy} from '../src/lib/invaders-power-copy.ts';
const idle={move:0,fire:false},fire={move:0,fire:true};
function game(){const s=newClassic(42);startClassic(s);s.shields=[];s.march=s.enemyFire=s.ufoDelay=999;return s;}
function advance(s:ClassicRun,seconds:number,firing=false){for(let i=0;i<Math.ceil(seconds/.01);i++)stepClassic(s,firing?fire:idle,.01);}
test('rapid fire raises rate and single projectile capacity, refreshes rather than stacking and expires',()=>{
 const s=game(),normal=game();collectPower(s,'rapid');advance(s,.5,true);advance(normal,.5,true);assert.ok(s.shots>normal.shots);assert.ok(s.bolts.filter(b=>b.friendly).length<=6);assert.ok(s.rapidTime>7.4);
 s.rapidTime=1;collectPower(s,'rapid');assert.equal(s.rapidTime,8);advance(s,8.1);assert.equal(s.rapidTime,0);
});
test('laser is held, continuous, finite and pierces the aligned depth stack, with one award per victim',()=>{
 const s=game();s.aliens=[0,1,2,3].map(row=>({id:900+row,col:0,row,x:0,z:-18+row*3.1,hp:row===0?2:1,value:row===0?30:10}));s.aliens.push({id:910,col:1,row:0,x:5,z:-18,hp:1,value:30});
 collectPower(s,'laser');stepClassic(s,idle,.01);assert.equal(s.laserActive,false);stepClassic(s,fire,.01);assert.equal(s.kills,3);assert.equal(s.laserActive,true);assert.equal(s.waveStats.hits,1);
 advance(s,.13,true);assert.equal(s.kills,4);assert.equal(s.score,60);assert.equal(s.aliens.length,1);assert.equal(s.waveStats.hits,2);advance(s,.5,true);assert.equal(s.kills,4);
 stepClassic(s,idle,.01);assert.equal(s.laserActive,false);advance(s,4);assert.equal(s.laserTime,0);stepClassic(s,fire,.01);assert.equal(s.laserActive,false);assert.ok(s.bolts.some(b=>b.friendly));
});
test('laser melts blocking cover before damaging anything behind it and preserves command weak spots',()=>{
 const s=game();s.aliens=[{id:900,col:0,row:0,x:0,z:0,hp:1,value:10}];s.shields=[{id:800,x:0,z:8,hp:2}];collectPower(s,'laser');
 stepClassic(s,fire,.01);assert.equal(s.laserEnd,8);assert.equal(s.kills,0);assert.equal(s.shields[0].hp,1);advance(s,.13,true);assert.equal(s.shields[0].hp,0);assert.equal(s.kills,0);advance(s,.13,true);assert.equal(s.kills,1);
 const boss=game();boss.aliens=[{id:999,col:0,row:0,x:0,z:0,hp:6,value:30,commander:true}];collectPower(boss,'laser');advance(boss,.2,true);assert.equal(boss.aliens[0].hp,6);assert.equal(boss.laserEnd,0);boss.x=.82;advance(boss,.2,true);assert.ok(boss.aliens[0].hp<6);
});
test('continuous beam intercepts hostile shots only along its visible unblocked segment',()=>{
 const s=game();collectPower(s,'laser');s.bolts=[{id:800,x:0,z:5,friendly:false},{id:801,x:3,z:5,friendly:false}];stepClassic(s,fire,.01);assert.equal(s.waveStats.intercepted,1);assert.equal(s.bolts.length,1);assert.equal(s.bolts[0].id,801);
 const blocked=game();collectPower(blocked,'laser');blocked.shields=[{id:777,x:0,z:8,hp:2}];blocked.bolts=[{id:888,x:0,z:2,friendly:false}];stepClassic(blocked,fire,.01);assert.equal(blocked.waveStats.intercepted,0);assert.equal(blocked.bolts.length,1);
});
test('split shot branches to just two direct row neighbours, never recursively or into another row',()=>{
 const s=game();s.aliens=[-8,-4,0,4,8].map((x,i)=>({id:900+i,col:i,row:2,x,z:0,hp:1,value:10}));s.aliens.push({id:999,col:2,row:0,x:0,z:-8,hp:1,value:30});
 collectPower(s,'split');s.bolts=[{id:700,x:0,z:.9,friendly:true,split:true}];s.waveStats.shots=1;s.shots=1;stepClassic(s,idle,.05);assert.equal(s.kills,3);assert.equal(s.score,30);assert.equal(s.waveStats.hits,1);assert.equal(s.splitLinks.length,2);assert.deepEqual(s.aliens.map(a=>a.x),[-8,8,0]);
 advance(s,.3);assert.equal(s.splitLinks.length,0);assert.equal(s.kills,3);
});
test('split flags survive expiry, respect armour, award once and do not proc on rocks or capsules',()=>{
 const s=game();s.aliens=[-4,0,4].map((x,i)=>({id:900+i,col:i,row:0,x,z:0,hp:2,value:30}));s.bolts=[{id:700,x:0,z:.9,friendly:true,split:true}];stepClassic(s,idle,.05);assert.ok(s.aliens.every(a=>a.hp===1));assert.equal(s.kills,0);
 const rock=game();rock.shields=[{id:800,x:0,z:8,hp:2}];rock.bolts=[{id:700,x:0,z:8.9,friendly:true,split:true}];stepClassic(rock,idle,.05);assert.equal(rock.splitLinks.length,0);
 const supply=game();supply.pickups=[{id:800,x:0,z:8,kind:'shield'}];supply.bolts=[{id:700,x:0,z:8.9,friendly:true,split:true}];stepClassic(supply,idle,.05);assert.equal(supply.splitLinks.length,0);assert.equal(supply.powerCollected,1);
});
test('all timers pause between waves and in menus; laser takes priority without multiplying its damage rate',()=>{
 const s=game();for(const kind of ['rapid','laser','split','double'] as const)collectPower(s,kind);s.phase='wave-clear';s.waveDelay=1;stepClassic(s,fire,.05);assert.deepEqual([s.rapidTime,s.laserTime,s.splitTime,s.doubleTime],[8,4,8,8]);assert.equal(s.laserActive,false);
 s.phase='ready';const before=JSON.stringify(s);stepClassic(s,fire,.05);assert.equal(JSON.stringify(s),before);s.phase='playing';stepClassic(s,fire,.01);assert.equal(s.cooldown,.12);assert.equal(s.shots,1);assert.equal(s.bolts.length,0);
 const fresh=newClassic();assert.deepEqual([fresh.rapidTime,fresh.laserTime,fresh.splitTime],[0,0,0]);
});
test('new supplies remain rare, separately randomized, localized and genuinely volumetric',()=>{
 const s=game(),seed=s.seed,counts=new Map<string,number>();for(let i=0;i<6000;i++){const kind=choosePower(s);counts.set(kind,(counts.get(kind)??0)+1);}assert.equal(s.seed,seed);assert.ok(counts.get('laser')!<counts.get('rapid')!*.6);assert.ok(!counts.has('repair'));
 for(const copy of Object.values(invadersPowerCopy))for(const kind of POWER_KINDS){assert.ok(copy[kind]);assert.ok(copy[(kind+'Body') as keyof typeof copy]);}
 const visuals=createPowerVisuals(new T.Group());assert.equal(visuals.root.children.length,6);for(const group of visuals.root.children){assert.equal(group.children.length,4);const size=new T.Box3().setFromObject(group).getSize(new T.Vector3());assert.ok(size.y>1&&size.x>1);group.traverse(o=>{if(o instanceof T.Mesh)assert.equal((o.material as T.Material).transparent,false);});}
});

test('laser kills cannot leave dead ships marching or triggering an invasion',()=>{
 const s=game();collectPower(s,'laser');s.aliens=[{id:999,col:0,row:3,x:0,z:15.4,hp:1,value:10}];s.march=0;stepClassic(s,fire,.01);assert.equal(s.phase,'wave-clear');assert.equal(s.reason,'');assert.equal(s.kills,1);
});
