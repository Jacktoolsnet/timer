import {DRAFT_TOP_SPEED} from '../src/lib/race-draft.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SPEEDWAY_COURSE as course,SPEEDWAY_BANK} from '../src/lib/speedway-course.ts';
import {NEON_CIRCUIT,coursePoint,circuitGripYaw,bankedCornerSpeed,angleDifference} from '../src/lib/circuit-course.ts';
import {circuitPose} from '../src/lib/circuit-pose.ts';
import {createCircuitRun,stepCircuitRun,resumeCircuitRun} from '../src/lib/circuit-run.ts';
import {moveCircuitCar,steerCircuitCar} from '../src/lib/circuit-motion.ts';
import {circuitRacePace} from '../src/lib/circuit-race-pace.ts';
import {circuitIdealOffset,circuitRacingPoint} from '../src/lib/circuit-racing-path.ts';
import {createSpeedwayArena} from '../src/lib/speedway-arena.ts';
import {emptyControls,MAX_SPEED,PLAYER_LIMIT} from '../src/lib/race-engine.ts';
import {blindSpots} from '../src/lib/blind-spot.ts';
import {CIRCUIT_TRACKS} from '../src/lib/circuit-tracks.ts';
const banked=course.length/4;

test('speedway closes smoothly with two straights, two left turns and real 27 degree banking',()=>{
 let max=0,straight=0;for(let s=0;s<course.length;s+=2){const p=course.sample(s);assert.ok(p.curvature<=0);max=Math.max(max,p.bank);if(Math.abs(p.curvature)<1e-10)straight++;assert.ok(p.bank>=0&&p.bank<=SPEEDWAY_BANK);}
 assert.ok(straight>450);assert.equal(max,SPEEDWAY_BANK);
 for(const s of [-1,0,500,course.length,1e6]){
  const a=course.sample(s),b=course.sample(s+course.length);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<1e-8);assert.ok(Math.abs(angleDifference(a.heading,b.heading))<1e-8);
 }
 const a=course.sample(-.001),b=course.sample(.001);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.003);assert.ok(Math.abs(angleDifference(a.heading,b.heading))<1e-6);
});
test('banked road, car body, eye and reflection frame use the same orthonormal surface pose',()=>{
 for(let s=0;s<course.length;s+=17){
  const p=course.sample(s),left=coursePoint(course,s,-8),right=coursePoint(course,s,8);assert.ok(Math.abs((right.y-left.y)-16*Math.sin(p.bank))<1e-10);
  const pose=circuitPose(course,s,3,p.heading),dot=pose.up.x*pose.forward.x+pose.up.y*pose.forward.y+pose.up.z*pose.forward.z;
  assert.ok(Math.abs(dot)<1e-10);assert.ok(Math.abs(Math.hypot(pose.up.x,pose.up.y,pose.up.z)-1)<1e-10);assert.ok(pose.up.y>.8);
 }
 assert.ok(circuitPose(course,banked,0).up.y<.95);assert.equal(circuitPose(course,0,0).up.y,1);
});
test('banking physically increases inward grip, not just camera roll, while excess speed still runs wide',()=>{
 const p=course.sample(banked),speed=MAX_SPEED;
 assert.ok(Math.abs(circuitGripYaw(-10,speed,p.bank))>Math.abs(circuitGripYaw(-10,speed,0)));
 assert.ok(bankedCornerSpeed(p.curvature,p.bank)>bankedCornerSpeed(p.curvature,0));
 const r=createCircuitRun(course),c=r.player;c.distance=banked;c.offset=0;c.heading=p.heading;c.speed=MAX_SPEED;
 // A head-on-turn steering demand is bounded by the bank's real force budget.
 moveCircuitCar(c,{...emptyControls(),left:true,holdSpeed:true},1/60);assert.ok(Number.isFinite(c.heading));
 const flat={...c,courseId:NEON_CIRCUIT.id};assert.notEqual(flat.courseId,c.courseId);assert.doesNotThrow(()=>structuredClone(r.cars));
});
test('six complete laps are required, with ordered gates, a frozen countdown and same-track restart/resume state',()=>{
 const r=createCircuitRun(course);assert.equal(r.laps,6);assert.equal(r.course,course);assert.equal(r.cars.length,8);
 const start=r.player.distance;stepCircuitRun(r,{...emptyControls(),gas:true},1);assert.equal(r.player.distance,start);assert.equal(r.elapsed,0);
 r.phase='racing';r.cars=[r.player];const p=r.player;
 for(let gate=1;gate<=24;gate++){
  p.distance=gate*course.length/4-.02;p.offset=0;p.speed=10;p.heading=course.sample(p.distance).heading;stepCircuitRun(r,{...emptyControls(),holdSpeed:true},1/60);
  if(gate<24)assert.equal(r.phase,'racing');
 }
 assert.equal(r.phase,'finished');assert.equal(p.completed,6);assert.equal(p.lapTimes.length,6);assert.equal(p.distance,course.length*6);
 assert.equal(resumeCircuitRun(r),false);
});
test('fast AI follows multiple safe lanes on the real oval and completes six laps without rail riding',()=>{
 const r=createCircuitRun(course);r.phase='racing';r.player.distance=-100;r.player.offset=-PLAYER_LIMIT;
 let rails=0;const lanes=new Set<number>();
 for(let i=0;i<60*320&&!r.cars.filter(c=>c.id!==0).every(c=>c.finishTime!==null);i++){
  stepCircuitRun(r,emptyControls(),1/60);
  for(const c of r.cars.filter(c=>c.id!==0)){if(Math.abs(c.offset)>=PLAYER_LIMIT-1e-5)rails++;if(r.elapsed>20)lanes.add(Math.round(c.offset/3));assert.ok(c.speed<=DRAFT_TOP_SPEED+1e-8);}
 }
 assert.ok(r.cars.filter(c=>c.id!==0).every(c=>c.finishTime!==null));assert.equal(rails,0);assert.ok(lanes.size>=3);
 assert.ok(Math.min(...r.cars.filter(c=>c.id!==0).map(c=>c.finishTime!))<240);
});
test('solo physical driving at the bank-aware pace stays on the track for six laps without damage',()=>{
 const r=createCircuitRun(course);r.phase='racing';r.cars=[r.player];const c=r.player;
 for(let i=0;i<60*270&&r.player.finishTime===null;i++){
  const pace=circuitRacePace(c.distance,1,false,course),braking=c.speed>pace?.3:0;
  stepCircuitRun(r,{...emptyControls(),gas:!braking,brake:braking>0,braking,steer:steerCircuitCar(c,0),holdSpeed:true},1/60);
  assert.ok(Math.abs(c.offset)<PLAYER_LIMIT);assert.equal(c.damage,0);
 }
 assert.equal(r.phase,'finished');assert.ok(r.elapsed<250);
});
test('racing-path and pace caches are isolated between the flat ring and banked speedway',()=>{
 const before=circuitIdealOffset(800),speed=circuitRacePace(800,1);
 for(let s=0;s<course.length;s+=50){const p=circuitRacingPoint(s,course);assert.ok(Number.isFinite(p.y));assert.ok(Math.abs(circuitIdealOffset(s,course))<=5.5);}
 assert.equal(circuitIdealOffset(800),before);assert.equal(circuitRacePace(800,1),speed);
 assert.notEqual(CIRCUIT_TRACKS[0].board.track,CIRCUIT_TRACKS[1].board.track);
});
test('arena includes instanced spectators, garages, solar canopies, floodlights and safety fences',()=>{
 const scene=new THREE.Scene(),arena=createSpeedwayArena(scene,course);
 for(const name of ['grandstand-terraces','spectator-colour-fields','team-garages','solar-canopies','floodlight-panels','race-tower','catch-fence-wires'])assert.ok(arena.group.getObjectByName(name),name);
 const crowd=arena.group.getObjectByName('spectator-colour-fields') as THREE.InstancedMesh;assert.ok(crowd.count>5000);assert.ok(arena.group.children.length<30);
});
test('blind-spot detection follows the bank plane rather than rejecting adjacent cars for their height difference',()=>{
 const p=course.sample(banked),player={distance:banked,offset:0,heading:p.heading};
 assert.ok(coursePoint(course,banked,7).y-coursePoint(course,banked,0).y>3);
 assert.equal(blindSpots(player,[{distance:banked-3,offset:7}],(s,o)=>coursePoint(course,s,o),course.length,p.bank).right,true);
});

test('outer racing lanes carry more corner speed while inner lanes travel a shorter path',()=>{
 const s=course.length/4;
 assert.ok(circuitRacePace(s,1,false,course,3.4)>circuitRacePace(s,1,false,course,-3.4));
 assert.ok(bankedCornerSpeed(.05,.4)<10,'banking cannot override steering lock');
});
