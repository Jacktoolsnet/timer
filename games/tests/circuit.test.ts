import {circuitIdealOffset} from '../src/lib/circuit-racing-path.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CIRCUIT_LENGTH,CIRCUIT_STEERING_CURVATURE,circuitFrame,circuitPoint,circuitTargetSpeed,angleDifference} from '../src/lib/circuit-course.ts';
import {createCircuitRun,stepCircuitRun,resumeCircuitRun,circuitPosition,circuitStandings,CIRCUIT_LAPS} from '../src/lib/circuit-run.ts';
import {emptyControls,FIXED_STEP,MAX_SPEED,PLAYER_LIMIT} from '../src/lib/race-engine.ts';
import {raceTime,circuitCopy} from '../src/lib/circuit-copy.ts';
test('circuit is a closed arc-length road, with periodic frame and seamless start/finish',()=>{
 assert.equal(Math.round(CIRCUIT_LENGTH*3000),10518694);assert.ok(CIRCUIT_LENGTH>3000&&CIRCUIT_LENGTH<4500,String(CIRCUIT_LENGTH));
 for(let s=-30;s<CIRCUIT_LENGTH;s+=13){
  const a=circuitFrame(s),b=circuitFrame(s+CIRCUIT_LENGTH),next=circuitFrame(s+1);
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8);assert.ok(Math.abs(angleDifference(a.heading,b.heading))<1e-8);
  assert.ok(Math.abs(Math.hypot(next.x-a.x,next.z-a.z)-1)<.002);
  assert.ok(Object.values(a).every(Number.isFinite));assert.equal(a.bank,0);
  const right=circuitPoint(s,5);assert.ok(Math.abs(Math.hypot(a.x-right.x,a.z-right.z)-5)<1e-8);
  assert.ok(Math.abs(circuitIdealOffset(s))<5.5);assert.ok(circuitTargetSpeed(s)>8&&circuitTargetSpeed(s)<=MAX_SPEED);
 }
 const before=circuitFrame(-.01),after=circuitFrame(.01);assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<.021);assert.ok(Math.abs(angleDifference(before.heading,after.heading))<.001);
});
test('eight-car grid starts in sixth, countdown freezes all cars and no time limit ends an idle race',()=>{
 const run=createCircuitRun();assert.equal(run.cars.length,8);assert.equal(new Set(run.cars.map(c=>c.id)).size,8);assert.equal(circuitPosition(run),6);
 const positions=run.cars.map(c=>c.distance);stepCircuitRun(run,{...emptyControls(),gas:true},1);assert.deepEqual(run.cars.map(c=>c.distance),positions);assert.equal(run.elapsed,0);
 stepCircuitRun(run,emptyControls(),1);stepCircuitRun(run,emptyControls(),1);assert.equal(run.phase,'racing');
 for(let i=0;i<600;i++)stepCircuitRun(run,emptyControls(),FIXED_STEP);
 assert.equal(run.player.speed,0);assert.equal(run.player.completed,0);assert.equal(run.phase,'racing');assert.ok(run.cars.some(c=>c.id!==0&&c.distance>100));
 const elapsed=run.elapsed,speed=run.cars[0].speed;assert.ok(resumeCircuitRun(run));stepCircuitRun(run,emptyControls(),1);assert.equal(run.elapsed,elapsed);assert.equal(run.cars[0].speed,speed);
});
test('ordered lap gates reject shortcut jumps, finish exactly three laps and freeze result',()=>{
 const shortcut=createCircuitRun();shortcut.phase='racing';shortcut.cars=[shortcut.player];shortcut.player.distance=CIRCUIT_LENGTH*.9;shortcut.player.heading=circuitFrame(shortcut.player.distance).heading;stepCircuitRun(shortcut,emptyControls(),FIXED_STEP);assert.equal(shortcut.player.gates,0);
 const run=createCircuitRun();run.phase='racing';run.cars=[run.player];
 // Cross each gate in order through ordinary stepping; a negative grid start is not a lap.
 stepCircuitRun(run,emptyControls(),FIXED_STEP);assert.equal(run.player.completed,0);
 for(let gate=1;gate<=12;gate++){
  const p=run.player;p.distance=gate*CIRCUIT_LENGTH/4-.01;p.heading=circuitFrame(p.distance).heading;p.offset=0;p.speed=20;
  stepCircuitRun(run,{...emptyControls(),holdSpeed:true},FIXED_STEP);
  assert.equal(p.gates,gate);assert.equal(p.completed,Math.floor(gate/4));
 }
 assert.equal(run.phase,'finished');assert.equal(run.player.lapTimes.length,3);assert.ok(run.player.finishTime!>0);assert.equal(circuitPosition(run),1);
 const snapshot=JSON.stringify(run);stepCircuitRun(run,{...emptyControls(),gas:true},1);assert.equal(JSON.stringify(run),snapshot);assert.equal(resumeCircuitRun(run),false);
});
test('solid rails and cars apply at the lap seam too',()=>{
 const run=createCircuitRun();run.phase='racing';run.player.distance=CIRCUIT_LENGTH-2;run.player.heading=circuitFrame(run.player.distance).heading;run.player.offset=0;run.player.speed=80;
 const ahead=run.cars.find(c=>c.id!==0)!;ahead.distance=3;ahead.offset=0;ahead.speed=0;run.cars=[run.player,ahead];
 stepCircuitRun(run,{...emptyControls(),gas:true},FIXED_STEP);assert.ok(run.player.speed<40);assert.equal(run.collisions,1);
 run.cars=[run.player];run.player.speed=70;run.player.offset=PLAYER_LIMIT+.1;stepCircuitRun(run,emptyControls(),FIXED_STEP);assert.ok(run.player.speed<=MAX_SPEED*.45);assert.ok(Math.abs(run.player.offset)<=PLAYER_LIMIT);
});
test('AI completes all three laps under the same grip/speed limits, without recycling or boosts',()=>{
 const run=createCircuitRun();run.phase='racing';run.player.offset=-PLAYER_LIMIT;run.player.distance=-100;
 for(let i=0;i<600/FIXED_STEP&&run.cars.some(c=>c.id!==0&&c.finishTime===null);i++){
  stepCircuitRun(run,emptyControls(),FIXED_STEP);
  for(const c of run.cars){assert.ok(c.speed>=0&&c.speed<=MAX_SPEED);assert.ok(Math.abs(c.offset)<=PLAYER_LIMIT+1e-8);}
 }
 const rivals=run.cars.filter(c=>c.id!==0);
 assert.ok(rivals.every(c=>c.finishTime!==null),JSON.stringify(rivals.map(c=>({id:c.id,d:c.distance,lap:c.completed,speed:c.speed}))));
 assert.ok(rivals.every(c=>c.lapTimes.length===CIRCUIT_LAPS));assert.ok(new Set(rivals.map(c=>Math.round(c.finishTime!))).size>1);
 assert.equal(circuitStandings(run).at(-1)?.id,0);
});
test('all four languages expose identical circuit labels and precise lap-time formatting',()=>{
 for(const copy of Object.values(circuitCopy))assert.deepEqual(Object.keys(copy).sort(),Object.keys(circuitCopy.en).sort());
 assert.equal(raceTime(61.234),'1:01.234');assert.equal(raceTime(null),'—');assert.equal(raceTime(59.9999),'1:00.000');
});

test('a pursuit driver can finish the entire real course with normal grip-limited controls',()=>{
 const run=createCircuitRun();run.phase='racing';run.cars=[run.player];let rails=0;
 for(let i=0;i<500/FIXED_STEP&&run.player.finishTime===null;i++){
  const c=run.player,frame=circuitFrame(c.distance),preview=circuitFrame(c.distance+25).heading;
  const desired=frame.heading+angleDifference(preview,frame.heading)+Math.atan2(-c.offset*1.1,Math.max(12,c.speed));
  const gain=1+4*(1-Math.min(1,c.speed/(180/3.6)))**2;
  const steer=Math.max(-1,Math.min(1,angleDifference(desired,c.heading)*3.5/(Math.max(3,c.speed)*CIRCUIT_STEERING_CURVATURE*gain)));
  const pace=circuitTargetSpeed(c.distance)*.9;
  stepCircuitRun(run,{...emptyControls(),gas:c.speed<pace,brake:c.speed>pace+1,steer},FIXED_STEP);
  if(run.rail)rails++;
 }
 assert.equal(run.phase,'finished');assert.equal(run.player.completed,3);assert.equal(rails,0,'recommended pace can negotiate every bend without a wall hit');
});

test('shared road frame offsets rotate with bank without changing the neutral centre',async()=>{
 const {pointOnRoad}=await import('../src/lib/road-frame.ts');const {endlessRoadFrame}=await import('../src/lib/race-course.ts');
 const frame={...endlessRoadFrame(100),bank:Math.PI/6};const center=pointOnRoad(frame),right=pointOnRoad(frame,4);assert.equal(center.y,frame.y);assert.ok(Math.abs(right.y-frame.y-2)<1e-8);assert.ok(Math.abs(Math.hypot(right.x-center.x,right.y-center.y,right.z-center.z)-4)<1e-8);
});
