import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCircuitRun,stepCircuitRun,stepCircuitFinishers,circuitPosition} from '../src/lib/circuit-run.ts';
import {circuitResultRows} from '../src/lib/circuit-results.ts';
import {CIRCUIT_TRACKS} from '../src/lib/circuit-tracks.ts';
import {emptyControls,FIXED_STEP} from '../src/lib/race-engine.ts';
import {trafficVehicle} from '../src/lib/race-vehicle.ts';

for(const track of CIRCUIT_TRACKS)test(track.id+': actual rival times arrive progressively after the player finishes',()=>{
 const run=createCircuitRun(track.course,track.laps);run.phase='racing';run.elapsed=track.laps*60;
 const line=track.course.length*track.laps;
 for(const c of run.cars){
  c.vehicleId=c.id===0?'future-bike':trafficVehicle(c.id);
  c.completed=track.laps-1;c.gates=track.laps*4-1;c.lapTimes=Array(track.laps-1).fill(60);c.lapStarted=run.elapsed-60;
  c.distance=line-(c.id===0?.01:80+c.id*50);c.offset=0;c.target=0;c.speed=70;c.heading=track.course.sample(c.distance).heading;
 }
 stepCircuitRun(run,{...emptyControls(),holdSpeed:true},FIXED_STEP);
 assert.equal(run.phase,'finished');assert.equal(circuitPosition(run),1);
 assert.equal(circuitResultRows(run).filter(row=>row.finished).length,1);
 const player=JSON.stringify(run.player),collisions=run.collisions,lapEvents=run.lapEvents,contact=[...run.contact],impact=run.impact,rail=run.rail;
 const finished=new Map<number,string>();let partial=false;
 for(let tick=0;tick<60/FIXED_STEP&&run.cars.some(c=>c.finishTime===null);tick++){
  stepCircuitFinishers(run,FIXED_STEP);
  const rows=circuitResultRows(run),count=rows.filter(row=>row.finished).length;
  if(count>1&&count<8)partial=true;
  assert.equal(JSON.stringify(run.player),player,'post-finish simulation never mutates the player');
  for(const c of run.cars){
   if(finished.has(c.id))assert.equal(JSON.stringify(c),finished.get(c.id),'a classified finisher stays immutable');
   else if(c.finishTime!==null)finished.set(c.id,JSON.stringify(c));
  }
  for(const row of rows.filter(row=>!row.finished)){assert.equal(row.time,null);assert.equal(row.gap,null);}
 }
 assert.equal(partial,true,'rivals finish at different instants instead of receiving projected times');
 assert.ok(run.cars.every(c=>c.finishTime!==null),'all seven remaining rivals can cross the occupied finish line');
 assert.equal(circuitPosition(run),1);assert.equal(run.collisions,collisions);assert.equal(run.lapEvents,lapEvents);
 assert.deepEqual([...run.contact],contact);assert.equal(run.impact,impact);assert.equal(run.rail,rail);
 const rows=circuitResultRows(run);
 for(const row of rows){assert.equal(row.gap,row.time!-run.player.finishTime!);assert.equal(run.cars.find(c=>c.id===row.id)!.lapTimes.length,track.laps);}
 const snapshot=JSON.stringify(run);stepCircuitFinishers(run,1);assert.equal(JSON.stringify(run),snapshot,'completed fields stop the clock');
});

test('post-finish stepping cannot bypass pause/countdown, advance a running race or accept invalid time',()=>{
 const run=createCircuitRun();
 for(const phase of ['countdown','racing','finished'] as const){
  run.phase=phase;
  for(const dt of phase==='finished'?[0,-1,NaN,Infinity]:[1]){
   const before=JSON.stringify(run);stepCircuitFinishers(run,dt);assert.equal(JSON.stringify(run),before);
  }
 }
});

test('an AI that finishes before the player no longer blocks the start/finish line',()=>{
 const run=createCircuitRun();run.phase='racing';run.elapsed=200;
 const ahead=run.cars.find(c=>c.id===1)!;ahead.finishTime=190;ahead.completed=run.laps;ahead.distance=run.course.length*run.laps;ahead.offset=0;ahead.speed=0;
 const p=run.player;p.distance=run.course.length*run.laps-6;p.heading=run.course.sample(p.distance).heading;p.offset=0;p.speed=60;p.gates=run.laps*4-1;p.completed=run.laps-1;
 run.cars=[p,ahead];const classified=JSON.stringify(ahead);
 stepCircuitRun(run,{...emptyControls(),gas:true},.2);
 assert.equal(run.phase,'finished');assert.equal(run.collisions,0);assert.equal(circuitPosition(run),2);assert.equal(JSON.stringify(ahead),classified);
});
