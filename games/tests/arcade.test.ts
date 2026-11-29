import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRaceScore,stepRaceScore,COMBO_WINDOW} from '../src/lib/race-score.ts';
import {createRace,emptyControls,stepRace,FIXED_STEP} from '../src/lib/race-engine.ts';
import {createCheckpointRun,stepCheckpointRun} from '../src/lib/checkpoint-run.ts';
import {createGamepadReader,gamepadControls,mergeDriving,stick,type PadLike} from '../src/lib/race-gamepad.ts';
function pad(index=0):PadLike{return {index,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false,touched:false}))};}
function press(p:PadLike,index:number,value=1){(p.buttons as GamepadButton[])[index]={value,pressed:value>.5,touched:value>0};}
test('distance, checkpoints and clean overtake chains award deterministic run-local points',()=>{
 const race=createRace(),score=createRaceScore();race.traffic=[];
 race.distance=109;stepRaceScore(score,race,.1,1);assert.equal(score.points,510);assert.equal(score.remainder,9);
 for(let i=1;i<=5;i++){race.overtakes++;stepRaceScore(score,race,.1,1);assert.equal(score.multiplier,i);}
 assert.equal(score.points,2010);assert.equal(score.bestCombo,5);assert.equal(score.comboRemaining,COMBO_WINDOW);
 stepRaceScore(score,race,COMBO_WINDOW+.01,1);assert.equal(score.multiplier,1);assert.equal(score.comboRemaining,0);assert.equal(score.points,2010);
 race.overtakes++;stepRaceScore(score,race,.1,1);assert.equal(score.points,2110);assert.equal(score.multiplier,1);
});
function closePass(offset=3.4,kmh=200,contact=false){
 const race=createRace(),score=createRaceScore(),car=race.traffic[0];race.traffic=[car];car.distance=6;car.offset=offset;car.passed=false;race.speed=kmh/3.6;
 stepRaceScore(score,race,.1,0);race.distance=12;car.passed=true;race.overtakes=1;if(contact)race.feedback='hit';
 stepRaceScore(score,race,.1,0);return {race,score};
}
test('a genuinely close, fast, clean pass earns the near bonus; wide, slow and touched passes do not',()=>{
 const near=closePass();assert.equal(near.score.nearMisses,1);assert.equal(near.score.points,301);
 for(const args of [[6,200,false],[3.4,100,false],[3.4,200,true],[2,200,false]] as const){const {score}=closePass(args[0],args[1],args[2]);assert.equal(score.nearMisses,0);assert.equal(score.points,101);}
 for(let i=0;i<100;i++)stepRaceScore(near.score,near.race,.01,0);assert.equal(near.score.nearMisses,1);assert.equal(near.score.points,301);
});
test('rails and vehicle contact break a combo without deleting points; recycled cars cannot repeat it',()=>{
 const {race,score}=closePass();race.overtakes++;stepRaceScore(score,race,.1,0);assert.equal(score.multiplier,2);const bank=score.points;
 race.rail=1;stepRaceScore(score,race,.1,0);assert.equal(score.points,bank);assert.equal(score.multiplier,1);assert.equal(score.comboRemaining,0);
 race.rail=0;race.feedback='hit';stepRaceScore(score,race,.1,0);assert.equal(score.multiplier,1);
 race.feedback='';race.traffic[0].passed=false;race.traffic[0].distance=race.distance+500;stepRaceScore(score,race,.1,0);
 race.traffic[0].passed=true;stepRaceScore(score,race,.1,0);assert.equal(score.points,bank);assert.equal(score.nearMisses,1);assert.ok(score.encounters.size<=race.traffic.length);
});
test('score is frozen through countdown and finished runs, and restarts cleanly without storage',()=>{
 const run=createCheckpointRun(),initial=structuredClone(run.score);stepCheckpointRun(run,{...emptyControls(),gas:true},1);assert.deepEqual(run.score,initial);
 run.phase='racing';run.timeLeft=.01;stepCheckpointRun(run,{...emptyControls(),gas:true},.1);assert.equal(run.phase,'finished');const final=structuredClone(run);
 stepCheckpointRun(run,{...emptyControls(),gas:true},1);assert.deepEqual(run,final);assert.deepEqual(createCheckpointRun().score,initial);
});
test('standard pads map stick, D-pad and independent analog triggers with a drift deadzone',()=>{
 const p=pad();assert.equal(stick(.13),0);assert.equal(stick(-.14),0);assert.equal(stick(1),1);assert.equal(stick(NaN),0);
 (p.axes as number[])[0]=-.57;press(p,7,.6);press(p,6,.2);const input=gamepadControls(p);
 assert.ok(Math.abs(input.steer!+.5)<1e-12);assert.equal(input.throttle,.6);assert.equal(input.braking,.2);assert.ok(input.left&&input.gas&&input.brake);
 (p.axes as number[])[0]=0;press(p,15);assert.equal(gamepadControls(p).steer,1);
});
test('connection requires neutral controls, pause is edge-triggered and unplug or replacement is reported',()=>{
 const reader=createGamepadReader(),p=pad();press(p,7);press(p,9);
 for(let i=0;i<3;i++){const state=reader.poll([null,p]);assert.equal(state.pause,false);assert.equal(state.input.gas,false);}
 press(p,9,0);press(p,7,0);reader.poll([p]);press(p,9);assert.equal(reader.poll([p]).pause,true);assert.equal(reader.poll([p]).pause,false);
 press(p,9,0);reader.poll([p]);press(p,0);assert.equal(reader.poll([p]).resume,true);assert.equal(reader.poll([p]).resume,false);
 assert.equal(reader.poll([]).disconnected,true);assert.equal(reader.poll([]).disconnected,false);
 reader.poll([p]);press(p,0,0);reader.poll([p]);assert.equal(reader.poll([pad(1)]).disconnected,true);
 const unknown:PadLike={...pad(),mapping:''};assert.equal(createGamepadReader().poll([unknown]).connected,false);
});
test('keyboard/touch overrides only its active axes; analog trigger pressure scales acceleration and braking',()=>{
 const p=pad();(p.axes as number[])[0]=.57;press(p,7,.5);
 const merged=mergeDriving({...emptyControls(),left:true},gamepadControls(p));assert.equal(merged.steer,-1);assert.equal(merged.throttle,.5);
 const full=createRace(),half=createRace();full.traffic=[];half.traffic=[];
 stepRace(full,{...emptyControls(),gas:true},FIXED_STEP);stepRace(half,gamepadControls(p),FIXED_STEP);assert.ok(Math.abs(full.speed/2-half.speed)<1e-10);
 full.speed=half.speed=30;stepRace(full,{...emptyControls(),brake:true},FIXED_STEP);stepRace(half,{...emptyControls(),braking:.5},FIXED_STEP);
 assert.ok(Math.abs((30-full.speed)/2-(30-half.speed))<1e-10);
 const still=createRace();still.traffic=[];for(let i=0;i<120;i++)stepRace(still,{...emptyControls(),steer:1},FIXED_STEP);assert.equal(still.distance,0);assert.equal(still.offset,0);
});
test('an actual swept-physics pass awards the near bonus once, without changing checkpoint time',()=>{
 const run=createCheckpointRun(),race=run.race,car=race.traffic[0];run.phase='racing';race.traffic=[car];race.speed=60;race.boostLast=Infinity;
 car.distance=35;car.offset=car.target=3.4;car.speed=30;car.driver=undefined;
 // Ideal test driver follows the tangent; the simulation still performs the complete pass.
 for(let i=0;i<150&&race.overtakes===0;i++){
  race.heading=Math.atan((32/230*Math.cos(race.distance/230))+(16/103*Math.cos(race.distance/103)));
  stepCheckpointRun(run,emptyControls(),FIXED_STEP);
 }
 assert.equal(race.overtakes,1);assert.equal(run.score.nearMisses,1);assert.ok(run.score.points>=300);
 assert.ok(Math.abs(run.timeLeft-(45-race.elapsed))<1e-8);assert.equal(run.completed,0);
 const score=run.score.points;for(let i=0;i<10;i++)stepCheckpointRun(run,emptyControls(),FIXED_STEP);assert.equal(run.score.nearMisses,1);assert.ok(run.score.points-score<3);
});
