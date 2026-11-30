import {planCircuitTraffic} from '../src/lib/circuit-ai.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCircuitRun,stepCircuitRun} from '../src/lib/circuit-run.ts';
import {circuitFrame,CIRCUIT_LENGTH} from '../src/lib/circuit-course.ts';
import {emptyControls,FIXED_STEP,CAR_WIDTH,CAR_GAP} from '../src/lib/race-engine.ts';
const wrap=(s:number)=>((s+CIRCUIT_LENGTH/2)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH-CIRCUIT_LENGTH/2;
test('launch holds grid corridors before progressively releasing the racing line',()=>{
 const run=createCircuitRun();run.phase='racing';
 for(let i=0;i<2.5/FIXED_STEP;i++){
  stepCircuitRun(run,emptyControls(),FIXED_STEP);
  for(const c of run.cars.filter(c=>c.id!==0))assert.ok(Math.abs(c.ai!.goal-c.ai!.gridOffset)<.01);
 }
 assert.equal(run.collisions,0);
});
test('the starting pack does not converge into each other or a stationary player',()=>{
 const run=createCircuitRun();run.phase='racing';
 let overlaps=0;
 for(let i=0;i<20/FIXED_STEP;i++){
  const previous=run.cars.map(c=>c.speed);
  stepCircuitRun(run,emptyControls(),FIXED_STEP);
  run.cars.forEach((c,index)=>{if(c.id!==0)assert.ok(previous[index]-c.speed<=48*FIXED_STEP+.001,'no collision-induced speed drop in the launch pack');});
  for(let a=0;a<run.cars.length;a++)for(let b=a+1;b<run.cars.length;b++){
   const x=run.cars[a],y=run.cars[b];
   if(Math.abs(wrap(x.distance-y.distance))<CAR_GAP-.02&&Math.abs(x.offset-y.offset)<CAR_WIDTH-.02)overlaps++;
  }
 }
 assert.equal(run.collisions,0);assert.equal(overlaps,0);
 assert.ok(run.cars.filter(c=>c.id!==0&&c.distance>100).length>=6);
});
for(const speed of [30,60,350/3.6])for(const location of [300,CIRCUIT_LENGTH+15]){
 test(`AI avoids parked player at ${location.toFixed(0)}m approaching at ${(speed*3.6).toFixed(0)}km/h`,()=>{
  const run=createCircuitRun();run.phase='racing';run.elapsed=20;
  const ai=run.cars[0];run.cars=[ai,run.player];
  run.player.distance=location;run.player.offset=0;run.player.heading=circuitFrame(location).heading;
  ai.distance=location-260;ai.offset=0;ai.speed=speed;ai.heading=circuitFrame(ai.distance).heading;
  for(let i=0;i<25/FIXED_STEP&&ai.distance<location+20;i++)stepCircuitRun(run,emptyControls(),FIXED_STEP);
  assert.equal(run.collisions,0,JSON.stringify({ai,player:run.player}));
  assert.ok(ai.distance>location+10,'free adjacent lane permits passing rather than permanent stopping');
 });
}
for(const location of [800,1500,2300])test(`the whole pack brakes for a parked player in bends at ${location}m, including later laps`,()=>{
 const run=createCircuitRun();run.phase='racing';run.player.distance=location;run.player.offset=0;run.player.heading=circuitFrame(location).heading;
 for(let i=0;i<600/FIXED_STEP;i++)stepCircuitRun(run,emptyControls(),FIXED_STEP);
 assert.equal(run.collisions,0,'blocked traffic must wait, not push a stationary player');
});
test('traffic waiting behind the grid player can continue when the obstruction leaves',()=>{
 const run=createCircuitRun();run.phase='racing';
 for(let i=0;i<5/FIXED_STEP;i++)stepCircuitRun(run,emptyControls(),FIXED_STEP);
 const rear=run.cars.find(c=>c.id===7)!;assert.ok(rear.distance<run.player.distance);
 run.player.offset=-8.5;
 for(let i=0;i<15/FIXED_STEP;i++)stepCircuitRun(run,emptyControls(),FIXED_STEP);
 assert.ok(rear.distance>150);assert.equal(run.collisions,0);
});

test('traffic decisions use the same snapshot regardless of car array order',()=>{
 const run=createCircuitRun();run.phase='racing';
 for(let i=0;i<8/FIXED_STEP;i++)stepCircuitRun(run,{...emptyControls(),gas:true},FIXED_STEP);
 const cars=structuredClone(run.cars);const reversed={...run,cars:cars.reverse(),player:cars.find(c=>c.id===0)!};
 const plans=planCircuitTraffic(run,FIXED_STEP),other=planCircuitTraffic(reversed,FIXED_STEP);
 for(const [id,control] of plans)assert.deepEqual(other.get(id),control);
});

test('a normal full-throttle launch does not require the player to brake immediately',()=>{
 const run=createCircuitRun();run.phase='racing';
 for(let i=0;i<2.5/FIXED_STEP;i++)stepCircuitRun(run,{...emptyControls(),gas:true},FIXED_STEP);
 assert.equal(run.collisions,0);
 assert.ok(run.cars.every(c=>c.speed>35),'all grid rows accelerate rather than creating a launch jam');
});
