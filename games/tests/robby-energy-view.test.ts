import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {robbyEnergyPose,robbyEnergySegments,ROBBY_ENERGY_SEGMENT_SECONDS,robbyEnergyMote,ROBBY_ENERGY_COLOR,ROBBY_ENERGY_PICKUP_SECONDS} from '../src/lib/robby-energy-view.ts';
import {newRobby,stepRobby,robbyLevelRows,ROBBY_LEVEL_COUNT} from '../src/lib/robby-engine.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';
import {robbyGuideCopy} from '../src/lib/robby-guide-copy.ts';

test('energy cell pulse stays small, finite and stationary for reduced motion',()=>{
 assert.equal(ROBBY_ENERGY_COLOR,'#63f3f5');assert.equal(ROBBY_ENERGY_PICKUP_SECONDS,.46);
 for(let index=0;index<176;index++)for(const seconds of [0,.5,1,2,20,600]){
  const p=robbyEnergyPose(seconds,index);assert.ok(p.lift>=.512&&p.lift<=.548);assert.ok(Math.abs(p.turn)<=.09);
  assert.ok(p.intensity>=.87&&p.intensity<=1.23);assert.ok(p.halo>=.255&&p.halo<=.345);
  assert.deepEqual(robbyEnergyPose(seconds,index,true),{lift:.53,turn:0,intensity:1.05,halo:.30});
 }
 assert.notDeepEqual(robbyEnergyPose(0,1),robbyEnergyPose(1,1));
});
test('three charge segments light in order from bottom to top and repeat smoothly',()=>{
 const step=ROBBY_ENERGY_SEGMENT_SECONDS;
 for(let cycle=0;cycle<4;cycle++)for(let segment=0;segment<3;segment++){
  const values=robbyEnergySegments((cycle*3+segment)*step,0);
  values.forEach((v,i)=>assert.ok(Math.abs(v-(i===segment?1:0))<1e-12));
 }
 const left=robbyEnergySegments(step-1e-7,0),right=robbyEnergySegments(step+1e-7,0);
 left.forEach((v,i)=>assert.ok(Math.abs(v-right[i])<1e-6));
 assert.notDeepEqual(robbyEnergySegments(0,0),robbyEnergySegments(0,1));
});
test('charge animation stays bounded with one bright segment, and is steady for reduced motion',()=>{
 for(const seconds of [-10,0,.1,.325,.65,1.3,1.95,600])for(const index of [0,10,57,175]){
  const values=robbyEnergySegments(seconds,index);
  assert.ok(values.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert.ok(Math.max(...values)>=.5-1e-12);assert.ok(Math.min(...values)<1e-12);
  assert.ok(Math.abs(values.reduce((a,b)=>a+b,0)-1)<1e-12);
  assert.deepEqual(robbyEnergySegments(seconds,index,true),[.7,.7,.7]);
 }
});
test('charge motes converge on Robby and shrink away, including clamped endpoints',()=>{
 const from={x:-3,y:2},to={x:1,y:-1};
 for(let seed=0;seed<8;seed++){
  for(const progress of [0,.1,.25,.5,.75,1]){
   const p=robbyEnergyMote(progress,from,to,seed);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.scale>=0&&p.scale<=.045);
  }
  assert.deepEqual(robbyEnergyMote(-1,from,to,seed),{...from,scale:.045});
  const end=robbyEnergyMote(2,from,to,seed);assert.ok(Math.abs(end.x-to.x)<1e-12&&Math.abs(end.y-to.y)<1e-12);assert.equal(end.scale,0);
 }
});
test('visual replacement preserves all 100 boards, pickup scoring, support and portal rules',()=>{
 for(let i=0;i<ROBBY_LEVEL_COUNT;i++){const g=newRobby(robbyLevelRows(i));assert.equal(g.total,8);assert.equal(g.hearts,0);}
 const g=newRobby(['########','#Rh.h.E#','########']);
 stepRobby(g,'right');assert.equal(g.hearts,1);assert.equal(g.score,100);stepRobby(g,'right');stepRobby(g,'right');assert.equal(g.hearts,2);assert.equal(g.score,200);
 stepRobby(g,'right');stepRobby(g,'right');assert.equal(g.phase,'won');
 const supported=newRobby(['######','#.O.E#','#Rhm.#','######']);stepRobby(supported);assert.equal(supported.objects[0].y,1);
});
for(const [lang,label] of [['de','Energiezellen'],['en','Energy cells'],['es','Celdas de energía'],['fr','Cellules d’énergie']] as const)test(`${lang}: HUD, guide, level hints and company copy describe energy cells`,()=>{
 assert.equal(robbyCopy[lang].hearts,label);
 assert.ok(robbyCopy[lang].description.toLowerCase().includes(label.toLowerCase()));
 assert.ok(robbyCampaignCopy(lang).bodies[0].toLowerCase().includes(label.toLowerCase()));
 assert.ok(robbyGuideCopy[lang].sections.goal.items[0].toLowerCase().includes(label.toLowerCase()));
 assert.doesNotMatch(JSON.stringify(robbyCopy[lang]),/Energieherz|energy hearts|corazones|cœurs/i);
 for(const name of ['robby-company','robby-blog']){
  const copy=JSON.parse(readFileSync(new URL(`../../company/src/lib/${name}.json`,import.meta.url),'utf8'));
  assert.ok(copy[lang][name==='robby-company'?'summary':'description'].toLowerCase().includes(label.toLowerCase()));
 }
});
test('HUD and result use one battery icon; renderer keeps the legacy tile identifier private',()=>{
 const page=readFileSync(new URL('../src/pages/[lang]/jacktools-robby-quest.astro',import.meta.url),'utf8');
 assert.equal((page.match(/<RobbyEnergyIcon\//g)||[]).length,2);assert.ok(!page.includes('♥'));
 const scene=readFileSync(new URL('../src/lib/robby-scene.ts',import.meta.url),'utf8');
 assert.ok(scene.includes("tile!=='heart'"));assert.ok(!scene.includes('heartShape'));assert.ok(!scene.includes('heartGeo'));
});
