import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createCheckpointRun,stepCheckpointRun,START_TIME,MAX_BANK,remainingDistance,sectionProgress,sectionLength} from '../src/lib/checkpoint-run.ts';
import {createCheckpointGates} from '../src/lib/checkpoint-gates.ts';
import {emptyControls,MAX_SPEED,roadHeading,FIXED_STEP} from '../src/lib/race-engine.ts';
const gas={...emptyControls(),gas:true,right:true};
function launch(){const run=createCheckpointRun();for(let i=0;i<180;i++)stepCheckpointRun(run,gas,FIXED_STEP);assert.equal(run.phase,'racing');return run;}
test('countdown freezes player, opponents and race time despite held driving input',()=>{
 const run=createCheckpointRun(),initial=structuredClone(run.race);
 for(let i=0;i<179;i++)stepCheckpointRun(run,gas,FIXED_STEP);
 assert.equal(run.phase,'countdown');assert.equal(run.timeLeft,START_TIME);assert.deepEqual(run.race,initial);
 stepCheckpointRun(run,gas,FIXED_STEP);assert.equal(run.phase,'racing');assert.equal(run.race.distance,0);
 stepCheckpointRun(run,{...emptyControls(),gas:true},FIXED_STEP);assert.ok(run.race.speed>0);assert.ok(run.timeLeft<START_TIME);
});
test('checkpoint carries remaining time forward, advances the gate and grants its bonus once',()=>{
 const run=launch();run.race.traffic=[];run.race.distance=run.nextDistance-.5;run.race.heading=roadHeading(run.race.distance);run.race.speed=MAX_SPEED;run.timeLeft=10;
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);
 assert.equal(run.completed,1);assert.equal(run.section,2);assert.equal(run.previousCheckpoint,1500);assert.equal(run.nextDistance,3100);
 assert.ok(run.timeLeft>37.9&&run.timeLeft<38);assert.equal(run.lastBonus,28);assert.ok(run.bonusRemaining>0);
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.completed,1);assert.ok(run.timeLeft<38);
 assert.ok(remainingDistance(run)>1590);assert.ok(sectionProgress(run)<.01);
});
test('time reserve is capped, sections stay achievable, and expired runs freeze',()=>{
 const run=launch();run.race.traffic=[];run.race.distance=1499.5;run.race.heading=roadHeading(run.race.distance);run.race.speed=MAX_SPEED;run.timeLeft=59;
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.timeLeft,MAX_BANK);assert.ok(run.lastBonus>1&&run.lastBonus<2);
 assert.equal(sectionLength(1000),1800);
 run.timeLeft=.005;stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.phase,'finished');assert.equal(run.timeLeft,0);
 const snapshot=structuredClone(run);stepCheckpointRun(run,gas,1);assert.deepEqual(run,snapshot);
 assert.deepEqual(createCheckpointRun(),createCheckpointRun());
});
test('a gate reached at the deadline wins, but a gate beyond it never grants overtime',()=>{
 for(const [gap,success] of [[MAX_SPEED*.005,true],[2,false]] as const){
  const run=launch();run.race.traffic=[];run.race.distance=1500-gap;run.race.heading=0;run.race.speed=MAX_SPEED;run.timeLeft=.005;
  stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.completed,success?1:0);assert.equal(run.phase,success?'racing':'finished');
 }
});
test('gates recycle without changing scene size and remain outside the collision corridor',()=>{
 const gates=createCheckpointGates(new Scene(),'Checkpoint'),run=launch();
 for(const distance of [0,1200,1500,100000]){run.race.distance=distance;gates.update(run);assert.equal(gates.group.children.length,3);}
 run.race.distance=1450;gates.update(run);
 const gate=gates.group.children[1];
 assert.equal(gate.children.filter(child=>child.name==='checkpoint-pylon').length,4);
 assert.equal(gate.children.filter(child=>child.name==='checkpoint-timing-strip').length,2);
 for(const post of gate.children.filter(child=>child.name==='checkpoint-pylon'))assert.ok(Math.abs(post.position.x)>10.5);
 assert.equal(gates.group.children[1].visible,true);assert.equal(gates.group.children[1].position.z,50);
});

test('a clean driving line can sustain several checkpoints within the time budget',()=>{
 const run=createCheckpointRun();run.race.traffic=[];
 for(let i=0;i<90/FIXED_STEP&&run.phase!=='finished';i++){
  const r=run.race,target=roadHeading(r.distance+18)+Math.atan(-r.offset/25);
  stepCheckpointRun(run,{gas:true,brake:false,left:r.heading>target+.004,right:r.heading<target-.004},FIXED_STEP);
 }
 assert.equal(run.phase,'racing');assert.ok(run.completed>=4);assert.ok(run.timeLeft>0&&run.timeLeft<=MAX_BANK);
});
