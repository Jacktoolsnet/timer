import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {createCheckpointRun,stepCheckpointRun,resumeCheckpointRun,START_TIME,MAX_BANK,remainingDistance,sectionProgress,sectionLength,checkpointBonus,sectionTimeExtra,COLLISION_PENALTY} from '../src/lib/checkpoint-run.ts';
import {createCheckpointGates} from '../src/lib/checkpoint-gates.ts';
import {emptyControls,MAX_SPEED,roadHeading,FIXED_STEP} from '../src/lib/race-engine.ts';
import {recommendedSpeed} from '../src/lib/driving-guide.ts';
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
 assert.equal(run.completed,1);assert.equal(run.section,2);assert.equal(run.previousCheckpoint,1500);assert.equal(run.nextDistance,3200);
 const bonus=checkpointBonus(1)+sectionTimeExtra(1500,1700,run.race.courseSeed);assert.ok(Math.abs(run.timeLeft-(10-FIXED_STEP+bonus))<1e-8);assert.equal(run.lastBonus,bonus);assert.ok(run.bonusRemaining>0);
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.completed,1);assert.ok(run.timeLeft<10+bonus);
 assert.ok(remainingDistance(run)>1690);assert.ok(sectionProgress(run)<.01);
});
test('time reserve is capped, sections stay achievable, and expired runs freeze',()=>{
 const run=launch();run.race.traffic=[];run.race.distance=1499.5;run.race.heading=roadHeading(run.race.distance);run.race.speed=MAX_SPEED;run.timeLeft=44;
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.timeLeft,MAX_BANK);assert.ok(run.lastBonus>1&&run.lastBonus<2);
 assert.equal(sectionLength(1000),2500);
 run.timeLeft=.005;stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.phase,'finished');assert.equal(run.timeLeft,0);
 const snapshot=structuredClone(run);stepCheckpointRun(run,gas,1);assert.deepEqual(run,snapshot);
 assert.deepEqual(createCheckpointRun(),createCheckpointRun());
});
test('a gate reached at the deadline wins, but a gate beyond it never grants overtime',()=>{
 for(const [gap,success] of [[MAX_SPEED*.005,true],[2,false]] as const){
  const run=launch();run.race.traffic=[];run.race.distance=1500-gap;run.race.heading=0;run.race.speed=MAX_SPEED;run.timeLeft=.005;
  stepCheckpointRun(run,{...emptyControls(),holdSpeed:true},FIXED_STEP);assert.equal(run.completed,success?1:0);assert.equal(run.phase,success?'racing':'finished');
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
 for(let i=0;i<105/FIXED_STEP&&run.phase!=='finished';i++){
  const r=run.race,target=roadHeading(r.distance+18)+Math.atan(-r.offset/25);
  const speed=recommendedSpeed(r.distance,r.courseSeed);
  stepCheckpointRun(run,{gas:r.speed<speed-1,brake:r.speed>speed+1,left:r.heading>target+.004,right:r.heading<target-.004},FIXED_STEP);
 }
 assert.equal(run.phase,'racing');assert.ok(run.completed>=4);assert.ok(run.timeLeft>0&&run.timeLeft<=MAX_BANK);
});

test('difficulty grows by checkpoint and then stays bounded; bends earn a deterministic allowance',()=>{
 for(let i=1;i<=50;i++){
  assert.equal(sectionLength(i),Math.min(2500,1500+200*(i-1)));
  assert.equal(checkpointBonus(i),Math.max(25,30-Math.floor((i-1)/2)));
  if(i>1){assert.ok(sectionLength(i)>=sectionLength(i-1));assert.ok(checkpointBonus(i)<=checkpointBonus(i-1));}
 }
 assert.equal(MAX_BANK,45);
 const extras=Array.from({length:40},(_,i)=>sectionTimeExtra(i*1200,2500,8417));
 assert.ok(extras.every(v=>v>=0&&v<=8));assert.ok(Math.max(...extras)>Math.min(...extras));
 assert.deepEqual(extras,Array.from({length:40},(_,i)=>sectionTimeExtra(i*1200,2500,8417)));
});
function crashRun(){
 const run=launch();run.race.traffic=[{id:0,distance:6,offset:0,target:0,speed:0,passed:false,contact:false}];
 run.race.speed=70;run.race.heading=0;run.race.boostLast=Infinity;return run;
}
test('a swept collision removes exactly two seconds once, despite held throttle and effect cooldown',()=>{
 const run=crashRun();run.race.cooldown=10;stepCheckpointRun(run,emptyControls(),FIXED_STEP);
 assert.equal(run.collisions,1);assert.equal(run.penaltySeconds,COLLISION_PENALTY);
 assert.ok(Math.abs(run.timeLeft-(45-FIXED_STEP-2))<1e-8);assert.ok(run.penaltyRemaining>0);
 for(let i=0;i<90;i++)stepCheckpointRun(run,{...emptyControls(),gas:true},FIXED_STEP);
 assert.equal(run.collisions,1);assert.equal(run.penaltySeconds,2);
 assert.ok(Math.abs(run.timeLeft-(45-run.race.elapsed-2))<1e-8);
});
test('a clearly separated new collision with the same rival is penalized again',()=>{
 const run=crashRun();stepCheckpointRun(run,emptyControls(),FIXED_STEP);
 const car=run.race.traffic[0];car.distance=run.race.distance+100;stepCheckpointRun(run,emptyControls(),FIXED_STEP);
 car.distance=run.race.distance+6;car.offset=car.target=run.race.offset=0;run.race.heading=0;run.race.speed=70;
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.collisions,2);assert.equal(run.penaltySeconds,4);
});
test('guardrails and rear AI contact do not cost extra time; a fatal crash expires the run immediately',()=>{
 const rail=launch();rail.race.traffic=[];rail.race.offset=8.749;rail.race.heading=.6;rail.race.speed=70;
 stepCheckpointRun(rail,emptyControls(),FIXED_STEP);assert.ok(rail.race.rail);assert.equal(rail.penaltySeconds,0);
 const rear=launch();rear.race.traffic=[{id:0,distance:-5.3,offset:0,target:0,speed:80,passed:false,contact:false}];
 stepCheckpointRun(rear,emptyControls(),FIXED_STEP);assert.equal(rear.penaltySeconds,0);
 const fatal=crashRun();fatal.timeLeft=1;stepCheckpointRun(fatal,emptyControls(),FIXED_STEP);
 assert.equal(fatal.timeLeft,0);assert.equal(fatal.phase,'finished');assert.equal(fatal.penaltySeconds,2);
 const snapshot=structuredClone(fatal);stepCheckpointRun(fatal,gas,1);assert.deepEqual(fatal,snapshot);
});
test('checkpoint cap never confiscates time that was already in the bank',()=>{
 const run=launch();run.race.traffic=[];run.timeLeft=59;run.race.distance=run.nextDistance-.5;run.race.speed=MAX_SPEED;run.race.heading=0;
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.completed,1);assert.equal(run.lastBonus,0);
 assert.ok(Math.abs(run.timeLeft-(59-FIXED_STEP))<1e-8);
});

test('resuming preserves progress and freezes the complete race for a fresh three-second countdown',()=>{
 const run=launch();run.race.traffic=[];run.race.speed=60;
 for(let i=0;i<60;i++)stepCheckpointRun(run,{...emptyControls(),gas:true},FIXED_STEP);
 const race=structuredClone(run.race),score=structuredClone(run.score),missions=structuredClone(run.missions),time=run.timeLeft;
 assert.equal(resumeCheckpointRun(run),true);assert.equal(run.countdown,3);
 for(let i=0;i<120;i++)stepCheckpointRun(run,gas,FIXED_STEP);
 assert.equal(run.phase,'countdown');assert.deepEqual(run.race,race);assert.deepEqual(run.score,score);assert.deepEqual(run.missions,missions);assert.equal(run.timeLeft,time);
 resumeCheckpointRun(run);assert.equal(run.countdown,3,'pausing mid-countdown restarts at three');
 for(let i=0;i<180;i++)stepCheckpointRun(run,gas,FIXED_STEP);
 assert.equal(run.phase,'racing');assert.deepEqual(run.race,race);assert.equal(run.timeLeft,time);
 stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.ok(run.race.distance>race.distance);assert.ok(run.timeLeft<time);
 run.phase='finished';const snapshot=structuredClone(run);assert.equal(resumeCheckpointRun(run),false);assert.deepEqual(run,snapshot);
});
