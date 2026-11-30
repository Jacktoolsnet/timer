import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRace,stepRace,emptyControls,FIXED_STEP,roadHeading,PLAYER_LIMIT,CAR_GAP} from '../src/lib/race-engine.ts';
import {createCircuitRun,stepCircuitRun} from '../src/lib/circuit-run.ts';
import {circuitFrame} from '../src/lib/circuit-course.ts';
import {PLAYER_REVERSE_SPEED,speedLabel} from '../src/lib/player-drive.ts';
import {createRaceScore,stepRaceScore} from '../src/lib/race-score.ts';
import {createCheckpointRun,stepCheckpointRun} from '../src/lib/checkpoint-run.ts';
const gas={...emptyControls(),gas:true},brake={...emptyControls(),brake:true};
for(const mode of ['endless','circuit'])test(`${mode}: hold brake to reverse, stop before forward, coast even with cruise enabled`,()=>{
 const circuit=createCircuitRun(),race=createRace();circuit.phase='racing';circuit.cars=[circuit.player];race.traffic=[];
 const car=mode==='endless'?race:circuit.player;car.distance=300;car.offset=0;car.heading=mode==='endless'?roadHeading(300,race.courseSeed):circuitFrame(300).heading;
 const step=(input=emptyControls())=>{if(mode==='endless')stepRace(race,input,FIXED_STEP);else stepCircuitRun(circuit,input,FIXED_STEP);};
 for(let i=0;i<15;i++)step(brake);assert.ok(!car.reversing);assert.equal(car.speed,0);
 for(let i=0;i<180;i++)step(brake);
 assert.equal(car.reversing,true);assert.ok(car.distance<290);assert.ok(car.speed>0&&car.speed<=PLAYER_REVERSE_SPEED);
 const before=car.distance;step(gas);assert.equal(car.reversing,true);assert.ok(car.distance<=before,'gas first brakes reverse motion');
 for(let i=0;i<120;i++)step(gas);assert.equal(car.reversing,false);assert.ok(car.speed>0);
 while(car.speed>0)step(brake);for(let i=0;i<150;i++)step(brake);
 for(let i=0;i<180;i++)step({...emptyControls(),holdSpeed:true});assert.equal(car.speed,0);
 const stopped={d:car.distance,o:car.offset};for(let i=0;i<60;i++)step({...emptyControls(),left:true});assert.equal(car.distance,stopped.d);assert.equal(car.offset,stopped.o);
});
test('endless cannot reverse past the start, stays inside rails and never boosts backwards',()=>{
 const race=createRace();race.traffic=[];
 for(let i=0;i<300;i++)stepRace(race,{...brake,right:true},FIXED_STEP);
 assert.equal(race.distance,0);assert.equal(race.speed,0);assert.ok(Math.abs(race.offset)<=PLAYER_LIMIT);assert.equal(race.boostCount,0);
});
test('distance points use furthest progress, not repeated forward/reverse movement',()=>{
 const race=createRace(),score=createRaceScore();race.traffic=[];
 for(const distance of [100,90,50,100,110]){race.distance=distance;stepRaceScore(score,race,FIXED_STEP,0);}
 assert.equal(score.points,11);assert.equal(score.lastDistance,110);
});
test('a reversing endless player cannot push rear traffic backwards',()=>{
 const race=createRace();race.distance=300;race.heading=roadHeading(300,race.courseSeed);race.reversing=true;race.speed=PLAYER_REVERSE_SPEED;
 const car=race.traffic[0];car.distance=300-CAR_GAP-.03;car.offset=car.target=race.offset=0;car.speed=0;race.traffic=[car];
 const before=car.distance;stepRace(race,brake,FIXED_STEP);
 assert.equal(race.speed,0);assert.ok(race.distance>=car.distance+CAR_GAP-.001);assert.ok(car.distance>=before-.01);
});
test('reverse through a checkpoint does not award time again; countdown freezes gear selection',()=>{
 const run=createCheckpointRun();run.race.traffic=[];
 for(let i=0;i<120;i++)stepCheckpointRun(run,brake,FIXED_STEP);assert.ok(!run.race.reversing);
 run.phase='racing';run.race.distance=run.nextDistance-.01;run.race.speed=10;stepCheckpointRun(run,gas,FIXED_STEP);assert.equal(run.completed,1);
 const bonus=run.lastBonus,gate=run.previousCheckpoint!;run.race.reversing=true;run.race.speed=3;run.race.distance=gate+.01;run.race.heading=roadHeading(run.race.distance,run.race.courseSeed);
 stepCheckpointRun(run,brake,FIXED_STEP);assert.equal(run.completed,1);assert.equal(run.lastBonus,bonus);
 assert.equal(speedLabel(5,true),'R 18');assert.equal(speedLabel(5),'18');
});
for(const mode of ['endless','circuit'])test(`${mode}: reverse steering changes yaw in the opposite direction and remains bounded`,()=>{
 for(const right of [false,true]){
  const race=createRace(),run=createCircuitRun();race.traffic=[];run.phase='racing';run.cars=[run.player];
  const car=mode==='endless'?race:run.player;car.distance=300;car.offset=0;car.speed=5;car.reversing=true;car.heading=mode==='endless'?roadHeading(300,race.courseSeed):circuitFrame(300).heading;
  const heading=car.heading;for(let i=0;i<30;i++){const input={...brake,left:!right,right};if(mode==='endless')stepRace(race,input,FIXED_STEP);else stepCircuitRun(run,input,FIXED_STEP);}
  assert.ok(right?car.heading<heading:car.heading>heading);assert.ok(Math.abs(car.offset)<=PLAYER_LIMIT);
 }
});
test('traffic predicts an oncoming reversing player instead of treating them as moving away',async()=>{
 const {safeTrafficLane}=await import('../src/lib/traffic-tactics.ts');
 const race=createRace(),car=race.traffic[0];race.traffic=[car];car.distance=300;car.offset=car.target=0;
 race.distance=420;race.offset=6;race.heading=0;race.speed=PLAYER_REVERSE_SPEED;
 assert.equal(safeTrafficLane(race,car,6,20),true);
 race.reversing=true;assert.equal(safeTrafficLane(race,car,6,20),false);
});
