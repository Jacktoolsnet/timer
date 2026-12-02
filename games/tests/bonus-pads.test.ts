import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {roadPadsBetween,boostPadsBetween,BOOST_WIDTH,TIME_PAD_SECONDS,REPAIR_PAD_FRACTION,type RoadPad} from '../src/lib/boost-layout.ts';
import {roadCurvature,roadHeading,endlessSurface} from '../src/lib/race-course.ts';
import {createCheckpointRun,stepCheckpointRun,resumeCheckpointRun,MAX_BANK} from '../src/lib/checkpoint-run.ts';
import {createRace,emptyControls,FIXED_STEP,stepRace} from '../src/lib/race-engine.ts';
import {speedLimit} from '../src/lib/race-damage.ts';
import {createBoostStrips} from '../src/lib/boost-strips.ts';
import {radarSnapshot} from '../src/lib/race-radar.ts';
const input={...emptyControls(),holdSpeed:true};
const layout=roadPadsBetween(8417,0,18000);
const padOf=(kind:string)=>layout.find(p=>p.kind===kind)!;
function approach(pad:RoadPad,time=20,damage=.2){
 const run=createCheckpointRun();run.phase='racing';run.timeLeft=time;run.nextDistance=pad.distance+10000;
 Object.assign(run.race,{distance:pad.distance-.2,offset:pad.offset,heading:roadHeading(pad.distance-.2),speed:60,damage,traffic:[]});return run;
}
test('seeded bonus layout mixes three types, bounded one-lane pairs with distinct choices, safe approaches and no long primary runs',()=>{
 for(const seed of [0,1,8417,0xffffffff]){
  const pads=roadPadsBetween(seed,0,90000);assert.deepEqual(pads,roadPadsBetween(seed,0,90000));
  const counts={boost:0,time:0,repair:0};let previous='',streak=0;
  for(const p of pads){counts[p.kind]++;assert.ok(Math.abs(p.offset)+BOOST_WIDTH/2<10);
   for(let d=-60;d<=60;d+=15)assert.ok(Math.abs(roadCurvature(p.distance+d,seed))<=.0041);
   const pair=pads.filter(other=>other.id===p.id);assert.ok(pair.length<=2);
   if(pair.length===2){assert.notEqual(pair[0].kind,pair[1].kind);assert.ok(Math.abs(pair[0].offset-pair[1].offset)>BOOST_WIDTH);assert.equal(pair[0].distance,pair[1].distance);}
   if(!p.choice){streak=p.kind===previous?streak+1:1;previous=p.kind;assert.ok(streak<=5);}
  }
  assert.ok(counts.boost>counts.time&&counts.boost>counts.repair);assert.ok(counts.time>10&&counts.repair>10);
  assert.ok(pads.some(p=>p.choice===1));
 }
 assert.notDeepEqual(layout,roadPadsBetween(123,0,18000));
 assert.ok(roadPadsBetween(8417,1e8,1e8+1400).length<=10);
});
test('time pad adds exactly three seconds with a capped reserve, no overlay, and no repeated awards on a long strip',()=>{
 const pad=padOf('time'),run=approach(pad);stepCheckpointRun(run,input,FIXED_STEP);
 assert.ok(Math.abs(run.timeLeft-(20-FIXED_STEP+TIME_PAD_SECONDS))<1e-8);assert.equal(run.race.timePadCount,1);assert.equal(run.bonusRemaining,0);
 for(let i=0;i<15;i++){run.race.offset=pad.offset;run.race.heading=roadHeading(run.race.distance);stepCheckpointRun(run,input,FIXED_STEP);}
 assert.equal(run.race.timePadCount,1);
 const full=approach(pad,MAX_BANK);stepCheckpointRun(full,input,FIXED_STEP);assert.equal(full.timeLeft,MAX_BANK);
});
test('repair restores five percentage points and motor capacity, never speed, negative damage, or banked repair credits',()=>{
 const pad=padOf('repair'),run=approach(pad),before=speedLimit(run.race),speed=run.race.speed;
 stepCheckpointRun(run,input,FIXED_STEP);assert.ok(Math.abs(run.race.damage!-(.2-REPAIR_PAD_FRACTION))<1e-10);assert.ok(speedLimit(run.race)>before);assert.ok(run.race.speed<=speed+.001);assert.equal(run.race.repairPadCount,1);
 for(const damage of [0,.02]){const r=approach(pad,20,damage);stepCheckpointRun(r,input,FIXED_STEP);assert.equal(r.race.damage,0);assert.equal(r.race.repairPadCount,damage===0?0:1);r.race.damage=.3;stepCheckpointRun(r,input,FIXED_STEP);assert.equal(r.race.damage,.3);}
});
test('pairs grant only the earliest chosen lane, not both bonuses after switching or reversing',()=>{
 const pair=layout.filter(p=>p.id===layout.find(p=>p.choice===1&&p.kind!=='boost')!.id);
 for(const first of pair){const run=approach(first);stepCheckpointRun(run,input,FIXED_STEP);const state=[run.race.boostCount,run.race.timePadCount,run.race.repairPadCount];
  const other=pair.find(p=>p!==first)!;Object.assign(run.race,{distance:other.distance+2,offset:other.offset,heading:roadHeading(other.distance+2)});stepCheckpointRun(run,input,FIXED_STEP);
  assert.deepEqual([run.race.boostCount,run.race.timePadCount,run.race.repairPadCount],state);
  Object.assign(run.race,{distance:first.distance-.2,offset:first.offset,heading:roadHeading(first.distance-.2)});stepCheckpointRun(run,input,FIXED_STEP);
  assert.deepEqual([run.race.boostCount,run.race.timePadCount,run.race.repairPadCount],state);
 }
});
test('countdown, finish, wrong lanes, rest and reverse cannot collect; restart clears consumption',()=>{
 const pad=padOf('time');
 for(const kind of ['countdown','finished','wrong','rest','reverse']){const run=approach(pad);
  if(kind==='countdown')resumeCheckpointRun(run);else if(kind==='finished')run.phase='finished';else if(kind==='wrong')run.race.offset=pad.offset===0?6:0;else if(kind==='rest')run.race.speed=0;else run.race.reversing=true;
  stepCheckpointRun(run,input,FIXED_STEP);assert.equal(run.race.timePadCount,0,kind);
 }
 const run=approach(pad,1);stepCheckpointRun(run,input,FIXED_STEP);assert.equal(run.race.padLast,pad.id);assert.equal(createRace().padLast,-1);
});
test('a bonus reached on the last clock slice can save the run, but cannot revive a finished race',()=>{
 const pad=padOf('time'),run=approach(pad,.01);stepCheckpointRun(run,input,.01);assert.equal(run.phase,'racing');assert.equal(run.timeLeft,3);
 run.timeLeft=0;stepCheckpointRun(run,input,FIXED_STEP);assert.equal(run.phase,'finished');const count=run.race.timePadCount;stepCheckpointRun(run,input,1);assert.equal(run.race.timePadCount,count);
});
test('AI uses green pads only and cannot consume the player choice or repair itself',()=>{
 for(const kind of ['time','repair']){const pad=padOf(kind),race=createRace(),car=race.traffic[0];race.traffic=[car];race.distance=pad.distance-100;race.offset=8;car.distance=pad.distance-.2;car.offset=car.target=pad.offset;car.speed=60;car.driver=undefined;
  stepRace(race,input,FIXED_STEP);assert.equal(car.boost,undefined);assert.equal(race.padLast,-1);assert.equal(race.timePadCount,0);assert.equal(race.repairPadCount,0);
 }
 assert.ok(boostPadsBetween(8417,0,18000).every(p=>layout.some(other=>other.id===p.id&&other.kind==='boost')));
});
test('rendered symbols, consumed state and radar share the typed layout with bounded surface-conformed meshes',()=>{
 const scene=new THREE.Scene(),strips=createBoostStrips(scene),run=createCheckpointRun();
 for(const kind of ['boost','time','repair']){const pad=padOf(kind);run.race.distance=pad.distance-60;strips.update(run.race);
  const mesh=strips.group.children.find(m=>m.visible&&m.userData.pad.id===pad.id&&m.userData.pad.kind===kind) as THREE.Mesh;
  assert.ok(mesh);assert.ok(mesh.geometry.drawRange.count>250);assert.ok(mesh.geometry.drawRange.count<=mesh.geometry.attributes.position.count);
  const positions=mesh.geometry.attributes.position;for(let i=0;i<mesh.geometry.drawRange.count;i++){const s=positions.getZ(i)+run.race.distance,p=endlessSurface(s);assert.ok(Number.isFinite(positions.getX(i)+positions.getY(i)+p.y));}
  const map=radarSnapshot(run);assert.ok(map.pads.some(p=>p.id===pad.id&&p.kind===kind));run.race.padLast=pad.id;assert.ok(!radarSnapshot(run).pads.some(p=>p.id===pad.id));run.race.padLast=-1;
 }
 for(const distance of [0,10000,1e8]){run.race.distance=distance;strips.update(run.race);assert.equal(strips.group.children.length,12);}
});

test('paint follows the actual asphalt triangles at crests, not an analytic curve that sinks under them',async()=>{
 const {renderedRoadSurface}=await import('../src/lib/endless-road-surface.ts');
 const road=(await import('../src/lib/race-road.ts')).createRaceRoad(new THREE.Scene(),new THREE.MeshBasicMaterial());
 for(const pad of layout){
  road.update(pad.distance);const mesh=road.group.getObjectByName('asphalt') as THREE.Mesh,positions=mesh.geometry.attributes.position;
  const base=Math.floor(pad.distance/8)*8-240,index=Math.floor((pad.distance-base)/8)*6;
  const a=new THREE.Vector3().fromBufferAttribute(positions,index),b=new THREE.Vector3().fromBufferAttribute(positions,index+1),c=new THREE.Vector3().fromBufferAttribute(positions,index+2);
  const t=(pad.distance-(base+Math.floor((pad.distance-base)/8)*8))/8,u=(-pad.offset+10)/20;
  const expected=t+u<=1?a.clone().multiplyScalar(1-t-u).addScaledVector(b,t).addScaledVector(c,u):c.clone().multiplyScalar(1-t).addScaledVector(b,1-u).addScaledVector(new THREE.Vector3().fromBufferAttribute(positions,index+5),t+u-1);
  const paint=renderedRoadSurface(pad.distance,-pad.offset,.06);
  assert.ok(Math.abs(paint.y-expected.y-.06)<1e-4);assert.ok(Math.abs(paint.x-expected.x)<1e-4);
 }
});
