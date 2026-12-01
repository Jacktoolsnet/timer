import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDraft,prepareDraft,draftLimit,draftAcceleration,cancelDraft,DRAFT_TOP_SPEED} from '../src/lib/race-draft.ts';
import {createCircuitRun,stepCircuitRun,resumeCircuitRun} from '../src/lib/circuit-run.ts';
import {NEON_CIRCUIT} from '../src/lib/circuit-course.ts';
import {SPEEDWAY_COURSE} from '../src/lib/speedway-course.ts';
import {createRace,stepRace,emptyControls,MAX_SPEED,roadHeading,FIXED_STEP} from '../src/lib/race-engine.ts';
import {speedLimit} from '../src/lib/race-damage.ts';
const gas={...emptyControls(),gas:true};
test('a moving wake gradually raises the same motor envelope; pulling alongside earns a separate finite pass window',()=>{
 const car={id:0,distance:0,offset:0,speed:MAX_SPEED},leader={id:1,distance:40,offset:0,speed:MAX_SPEED},d=createDraft();
 for(let i=0;i<150;i++){prepareDraft(car,d,[car,leader],1/60,1,0);assert.ok(draftLimit(car,d)<=MAX_SPEED*1.04+1e-8);}
 assert.ok(d.charge>.99);assert.ok(draftLimit(car,d)>MAX_SPEED);assert.equal(d.count,0);
 car.offset=3;prepareDraft(car,d,[car,leader],1/60,1,0);assert.equal(d.count,1);assert.equal(d.remaining,2.6);assert.ok(draftLimit(car,d)>MAX_SPEED*1.07);
 for(let i=0;i<240;i++)prepareDraft(car,d,[car,leader],1/60,1,0);assert.equal(d.remaining,0);assert.equal(draftLimit(car,d),MAX_SPEED);
});
test('leader switches cannot carry a charge, nearest obstructions block more distant wakes, reverse/rest cannot generate a wake',()=>{
 const car={id:0,distance:0,offset:0,speed:90},leader={id:1,distance:40,offset:0,speed:90},d=createDraft();
 for(let i=0;i<150;i++)prepareDraft(car,d,[leader],1/60,1,0);
 prepareDraft(car,d,[{...leader,id:2}],1/60,1,0);assert.ok(d.charge<.01);
 prepareDraft(car,d,[leader,{...leader,id:3,distance:8}],1/60,1,0);assert.equal(d.inCone,false);
 for(const stopped of [{...leader,speed:0},{...leader,reversing:true}]){cancelDraft(d);prepareDraft(car,d,[stopped],1,1,0);assert.equal(d.charge,0);prepareDraft(car,d,[{...stopped,distance:8},leader],1,1,0);assert.equal(d.inCone,false);}
});
test('lap wrapping charges only a nearby car ahead; rear traffic and another circuit leg never qualify',()=>{
 const car={id:0,distance:SPEEDWAY_COURSE.length-20,offset:0,speed:90},leader={id:1,distance:20,offset:0,speed:90},d=createDraft();
 prepareDraft(car,d,[leader],1,1,0,false,SPEEDWAY_COURSE.length);assert.ok(d.inCone);
 cancelDraft(d);prepareDraft(car,d,[{...leader,distance:car.distance-40}],1,1,0,false,SPEEDWAY_COURSE.length);assert.equal(d.inCone,false);
 prepareDraft(car,d,[{...leader,distance:SPEEDWAY_COURSE.length/2}],1,1,0,false,SPEEDWAY_COURSE.length);assert.equal(d.inCone,false);
});
test('all interruption paths cancel assistance and damage scales both wake and passing limits',()=>{
 const c={id:0,distance:0,offset:0,speed:90,damage:.25},lead={id:1,distance:40,offset:0,speed:90};
 for(const reason of ['brake','gas','rail','reverse']){
  const d=createDraft();d.charge=1;d.remaining=2;d.inCone=true;
  prepareDraft({...c,reversing:reason==='reverse'},d,[lead],1/60,reason==='gas'?0:1,reason==='brake'?1:0,reason==='rail');assert.equal(draftLimit(c,d),speedLimit(c));assert.equal(draftAcceleration(d),0);
 }
 const d=createDraft();d.charge=1;d.inCone=true;assert.ok(draftLimit(c,d)<MAX_SPEED);assert.ok(draftLimit(c,d)<=speedLimit(c,DRAFT_TOP_SPEED));
});
for(const course of [NEON_CIRCUIT,SPEEDWAY_COURSE])test(course.id+': actual movement exceeds normal top speed gradually in a real wake, brakes cancel it, countdown freezes it',()=>{
 const run=createCircuitRun(course);run.phase='racing';run.elapsed=20;
 const c=run.player,lead=run.cars.find(c=>c.id!==0)!;run.cars=[c,lead];
 c.distance=0;c.offset=lead.offset=lead.target=0;c.heading=course.sample(0).heading;c.speed=MAX_SPEED;
 // Keep this test in one straight corridor, isolating the shared aero from steering.
 for(let i=0;i<170;i++){
  c.distance=0;c.heading=course.sample(0).heading;lead.distance=40;lead.heading=course.sample(40).heading;lead.speed=MAX_SPEED;
  const before=c.speed;stepCircuitRun(run,gas,FIXED_STEP);assert.ok(c.speed-before<.4);assert.ok(c.speed<=DRAFT_TOP_SPEED);
 }
 assert.ok(c.draft!.charge>.99);assert.ok(c.speed>MAX_SPEED+1);
 const charge=c.draft!.charge;resumeCircuitRun(run);stepCircuitRun(run,gas,1);assert.equal(c.draft!.charge,charge);
 run.phase='racing';stepCircuitRun(run,{...emptyControls(),brake:true},FIXED_STEP);assert.equal(c.draft!.charge,0);assert.equal(c.draft!.remaining,0);
});
test('endless movement gains real wake speed without teleportation or stacking with green boost pads',()=>{
 const r=createRace();r.traffic=r.traffic.slice(0,1);const lead=r.traffic[0];lead.driver=undefined;lead.speed=MAX_SPEED;r.speed=MAX_SPEED;r.boostLast=Infinity;
 for(let i=0;i<170;i++){lead.distance=r.distance+40;lead.offset=lead.target=r.offset;r.heading=roadHeading(r.distance,r.courseSeed);const before=r.speed;stepRace(r,gas,FIXED_STEP);assert.ok(r.speed-before<.4);}
 assert.ok(r.speed>MAX_SPEED+1);assert.ok(r.draft.charge>.99);
 r.boostPhase='holding';r.boostTime=1;r.boostTarget=400/3.6;r.boostBase=MAX_SPEED;stepRace(r,gas,FIXED_STEP);assert.equal(r.draft.charge,0);assert.equal(r.draft.remaining,0);assert.ok(r.speed<=400/3.6);
});
for(const course of [NEON_CIRCUIT,SPEEDWAY_COURSE])test(course.id+': AI receives the same wake advantage, while ordinary curve and following limits remain active',()=>{
 const run=createCircuitRun(course);run.phase='racing';run.elapsed=20;
 const follower=run.cars.find(c=>c.id===1)!;run.cars=[run.player,follower];run.player.speed=follower.speed=MAX_SPEED;run.player.offset=follower.offset=0;
 let maximum=0,charge=0;
 for(let i=0;i<200;i++){
  follower.distance=0;follower.offset=0;follower.heading=course.sample(0).heading;
  run.player.distance=65;run.player.offset=0;run.player.heading=course.sample(65).heading;run.player.speed=MAX_SPEED;
  stepCircuitRun(run,gas,FIXED_STEP);maximum=Math.max(maximum,follower.speed);charge=Math.max(charge,follower.draft!.charge);
 }
 assert.ok(charge>.1);assert.ok(maximum>MAX_SPEED+.5);assert.ok(maximum<=DRAFT_TOP_SPEED);assert.equal(run.collisions,0);
});
test('endless traffic also gains speed from a moving leader, without changing its seeded cruise profile',()=>{
 const r=createRace();r.distance=200;r.offset=-8;r.traffic=r.traffic.slice(0,2);const [rear,front]=r.traffic;
 for(const c of r.traffic){c.driver=undefined;c.speed=MAX_SPEED;c.offset=c.target=0;}
 rear.speed=300/3.6;let max=0;
 for(let i=0;i<180;i++){
  rear.distance=0;rear.offset=rear.target=0;front.distance=65;front.offset=front.target=0;
  stepRace(r,emptyControls(),FIXED_STEP);max=Math.max(max,rear.motionSpeed??0);
 }
 assert.ok(rear.draft!.charge>.99);assert.ok(max>300/3.6+1);assert.equal(rear.speed,300/3.6);
});
test('real damaged circuit motors retain their lowered ceiling even during a fully charged wake',()=>{
 const r=createCircuitRun(SPEEDWAY_COURSE);r.phase='racing';r.elapsed=20;const c=r.player,lead=r.cars.find(c=>c.id!==0)!;r.cars=[c,lead];c.damage=.25;c.speed=speedLimit(c);
 for(let i=0;i<180;i++){c.distance=0;c.offset=0;c.heading=0;lead.distance=65;lead.offset=0;lead.speed=MAX_SPEED;lead.heading=0;stepCircuitRun(r,gas,FIXED_STEP);}
 assert.ok(c.draft!.charge>.99);assert.ok(c.speed>speedLimit(c));assert.ok(c.speed<=speedLimit(c)*1.04+1e-8);assert.ok(c.speed<MAX_SPEED);
});
