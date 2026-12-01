import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {recommendedSpeed,guideSample,idealOffset,paceRatio} from '../src/lib/driving-guide.ts';
import {RACING_LINE_LIMIT} from '../src/lib/racing-path.ts';
import {createRacingLine} from '../src/lib/racing-line.ts';
import {biomeAt,BIOMES,roadAt,cornerSpeed} from '../src/lib/race-course.ts';
import {createRace,emptyControls,stepRace,FIXED_STEP,MAX_SPEED,roadHeading} from '../src/lib/race-engine.ts';
import {createMissions,stepMissions,missionGoals} from '../src/lib/race-missions.ts';
import {createRaceScore} from '../src/lib/race-score.ts';
import {createRecords,RECORDS_KEY,emptyBests} from '../src/lib/race-records.ts';
import {stepDraft} from '../src/lib/race-draft.ts';
import {trafficPressure,weatherAt} from '../src/lib/race-director.ts';
const start=(biome:string)=>Array.from({length:11},(_,i)=>i*1200).find(s=>biomeAt(s)===biome)!;
test('the guide starts braking before the tight bend and leaves margin below the full brake',()=>{
 let sharp=start('mountains');for(let s=sharp;s<start('mountains')+1200;s+=5)if(cornerSpeed(s)<cornerSpeed(sharp))sharp=s;
 assert.ok(recommendedSpeed(sharp,8417)<230/3.6);
 const before=sharp-100;assert.ok(recommendedSpeed(before,8417)<MAX_SPEED);assert.ok(recommendedSpeed(before,8417)>recommendedSpeed(sharp,8417));
 assert.equal(guideSample(sharp,MAX_SPEED,8417).state,'brake');assert.equal(guideSample(sharp,0,8417).state,'accelerate');
 const target=recommendedSpeed(sharp,8417);assert.equal(guideSample(sharp,target,8417).state,'perfect');
 assert.equal(paceRatio(455/3.6,MAX_SPEED),1); // A straight-road boost never demands pointless braking.
 for(let s=0;s<12000;s+=13)assert.ok(Math.abs(idealOffset(s,8417))<=RACING_LINE_LIMIT);
});
test('the racing line is opt-in, world-aligned, bounded and changes speed colours without moving the car',()=>{
 const scene=new THREE.Scene(),line=createRacingLine(scene),race=createRace();const unchanged=structuredClone(race);
 line.update(race,false);assert.equal(line.mesh.visible,false);line.update(race,true);assert.equal(line.mesh.visible,true);assert.deepEqual(race,unchanged);
 const geometry=line.mesh.geometry,count=geometry.attributes.position.count,blue=Array.from(geometry.attributes.color.array);
 race.speed=MAX_SPEED;line.update(race,true);assert.notDeepEqual(Array.from(geometry.attributes.color.array),blue);
 for(const d of [605,start('mountains')+600,1e8]){race.distance=d;line.update(race,true);assert.equal(geometry.attributes.position.count,count);assert.ok(Array.from(geometry.attributes.position.array).every(Number.isFinite));const s=Math.floor(d/2)*2-8,p=roadAt(s);assert.ok(Math.abs(geometry.attributes.position.getY(0)-(p.y+.12))<.0001);}
});
test('all ten biomes alternate demanding and recovery stretches without repeated neighbours',()=>{
 for(const seed of [0,1,8417,998181])for(let i=1;i<65;i++){
  const biome=biomeAt(i*1200,seed),hard=['mountains','city','forest','harbor','canyon'].includes(biome);
  assert.equal(hard,i%2===1);if(i>1)assert.notEqual(biome,biomeAt((i-1)*1200,seed));
 }
 for(let d=0;d<1e5;d+=113){const p=trafficPressure(d,8417);assert.ok(p>=.15&&p<=.85);}
 assert.ok(trafficPressure(14400,8417)>trafficPressure(0,8417));
});
test('weather fades continuously at region joins and never changes steering or grip',()=>{
 for(let i=1;i<20;i++){const s=i*1200,a=weatherAt(s-.001,8417),b=weatherAt(s+.001,8417);assert.ok(Math.abs(a.wet-b.wet)<.0001);assert.ok(Math.abs(a.mist-b.mist)<.0001);}
 for(const seed of [1,8417,99])for(const d of [0,1200,1e8]){const w=weatherAt(d,seed);assert.ok(w.wet>=0&&w.wet<=.8);assert.ok(w.mist>=0&&w.mist<=.0007);}
});
test('each habitat task is achievable, pays once, and uses only run-local bounded state',()=>{
 for(const biome of BIOMES){
  const race=createRace(),score=createRaceScore();race.distance=start(biome);race.traffic=[];
  const missions=createMissions(race,score);stepMissions(missions,race,score,.01);const goal=missionGoals[biome];
  if(['city','harbor'].includes(biome))score.cleanOvertakes+=goal;
  else if(biome==='forest')score.nearMisses++;
  else if(biome==='desert')race.speed=300/3.6;
  else race.distance+=goal;
  stepMissions(missions,race,score,biome==='desert'?6.1:biome==='tunnel'?10:.1);
  assert.equal(missions.active.completed,true,biome);assert.equal(missions.completed,1);assert.equal(score.points,750);
  for(let i=0;i<20;i++)stepMissions(missions,race,score,.1);assert.equal(score.points,750);assert.ok(missions.visited.size<=BIOMES.length);
 }
});
test('contact resets clean tasks without taking points; new landscapes replace rather than accumulate tasks',()=>{
 const race=createRace(),score=createRaceScore(),missions=createMissions(race,score);race.traffic=[];race.distance=300;stepMissions(missions,race,score,.1);assert.equal(missions.active.progress,300);
 race.feedback='hit';stepMissions(missions,race,score,.1);assert.equal(missions.active.progress,0);assert.equal(score.points,0);
 race.feedback='';race.distance=1300;stepMissions(missions,race,score,.1);assert.equal(missions.active.region,1);
});
test('slipstream charges only under acceleration in a safe wake, kicks on leaving, and brake cancels it',()=>{
 const race=createRace(),car=race.traffic[0];race.traffic=[car];car.distance=40;car.speed=60;car.driver=undefined;car.offset=car.target=0;race.speed=60;race.boostLast=Infinity;
 // Hold a repeatable wake without teleport-based overtakes; isolate the aerodynamic state.
 for(let i=0;i<165;i++){car.distance=race.distance+40;car.offset=race.offset;race.heading=roadHeading(race.distance);stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);}
 assert.ok(race.draft.charge>.99);const before=race.speed;car.offset=car.target=race.offset+4;stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);assert.equal(race.draft.count,1);assert.ok(race.speed>before);assert.ok(race.speed<=385/3.6);
 stepRace(race,{...emptyControls(),brake:true},FIXED_STEP);assert.equal(race.draft.remaining,0);assert.equal(race.draft.charge,0);
});
function memory(){const map=new Map<string,string>();let writes=0;return {map,get writes(){return writes;},getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{writes++;map.set(k,v);},removeItem:(k:string)=>map.delete(k)};}
test('records require separate explicit opt-in and can be revoked and removed completely',()=>{
 const store=memory(),records=createRecords(store);assert.equal(store.writes,0);assert.equal(records.state.enabled,false);assert.equal(records.finish({...emptyBests(),points:500}),false);assert.equal(store.writes,0);
 assert.equal(records.enable(true),true);records.finish({...emptyBests(),points:500,distance:1234,combo:3});records.finish({...emptyBests(),points:100,nearMisses:2});
 assert.equal(records.state.best.points,500);assert.equal(records.state.best.nearMisses,2);assert.equal(createRecords(store).state.best.distance,1234);
 records.clear();assert.equal(records.state.best.points,0);assert.equal(records.state.enabled,true);
 records.enable(false);assert.equal(store.map.has(RECORDS_KEY),false);assert.equal(createRecords(store).state.enabled,false);
});
test('blocked and corrupt storage never prevents racing or grants implicit consent',()=>{
 const blocked={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');},removeItem:()=>{throw Error('blocked');}};
 const r=createRecords(blocked);assert.equal(r.state.enabled,false);assert.equal(r.enable(true),false);assert.equal(r.state.enabled,false);
 const store=memory();for(const raw of ['bad','{}',JSON.stringify({version:1,enabled:true,best:{...emptyBests(),points:-1}})]){store.map.set(RECORDS_KEY,raw);const r=createRecords(store);assert.equal(r.state.enabled,false);assert.equal(store.writes,0);}
});
test('a charged wake cannot launch straight into a rival or add draft while a green boost is active',()=>{
 for(const phase of ['close','pad'] as const){
  const race=createRace(),car=race.traffic[0];race.traffic=[car];car.distance=10;car.offset=car.target=0;car.driver=undefined;car.speed=race.speed=60;race.boostLast=Infinity;
  race.draft.charge=1;race.draft.inCone=true;race.draft.followed=car.id;
  if(phase==='pad'){race.boostPhase='holding';race.boostTime=1;race.boostBase=60;race.boostTarget=78;}
  stepRace(race,{...emptyControls(),gas:true},FIXED_STEP);assert.equal(race.draft.count,0);assert.equal(race.draft.remaining,0);
 }
});

test('a real gradual pull-out can release a charged draft, but straight-line closing never does',()=>{
 const race=createRace(),car=race.traffic[0];race.traffic=[car];race.speed=80;car.distance=40;car.offset=0;
 for(let i=0;i<160;i++)stepDraft(race,FIXED_STEP,1,0);assert.equal(race.draft.charge,1);
 for(let i=0;i<18;i++){race.offset=i*.18;stepDraft(race,FIXED_STEP,1,0);}
 assert.equal(race.draft.count,1);assert.ok(race.draft.remaining>0);assert.ok(race.speed>80);
});
test('another tab cannot overwrite a higher best or resurrect consent after deletion',()=>{
 const store=memory(),first=createRecords(store);first.enable(true);const second=createRecords(store);
 first.finish({...emptyBests(),points:900});second.finish({...emptyBests(),points:200,nearMisses:3});
 assert.equal(createRecords(store).state.best.points,900);assert.equal(createRecords(store).state.best.nearMisses,3);
 first.enable(false);const before=store.writes;assert.equal(second.finish({...emptyBests(),points:1000}),false);assert.equal(second.state.enabled,false);assert.equal(store.map.has(RECORDS_KEY),false);assert.equal(store.writes,before);
});
