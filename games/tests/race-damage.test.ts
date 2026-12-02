import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crashDamage,scrapeDamage,speedLimit,damageFraction,MAX_DAMAGE,ABSOLUTE_TOP_SPEED} from '../src/lib/race-damage.ts';
import {boostState,activateBoost,advanceBoost} from '../src/lib/boost-motion.ts';
import {createRace,stepRace,emptyControls,FIXED_STEP,MAX_SPEED,PLAYER_LIMIT,CAR_GAP,roadHeading} from '../src/lib/race-engine.ts';
import {createCircuitRun,stepCircuitRun,resumeCircuitRun} from '../src/lib/circuit-run.ts';
import {circuitFrame} from '../src/lib/circuit-course.ts';
const gas={...emptyControls(),gas:true},cruise={...emptyControls(),holdSpeed:true};

test('damage scales with normal impact speed, accumulates, and has a driveable floor',()=>{
 const light={damage:0},hard={damage:0};crashDamage(light,3);crashDamage(hard,90);
 assert.ok(light.damage>0&&light.damage<.003);assert.ok(hard.damage>.15&&hard.damage<.2);
 const previous=hard.damage;crashDamage(hard,90);assert.ok(hard.damage>previous);
 for(let i=0;i<1000;i++)crashDamage(hard,150);
 assert.equal(damageFraction(hard),MAX_DAMAGE);assert.ok(speedLimit(hard)>100/3.6);
 const unchanged=hard.damage;for(const speed of [0,.5,-20,NaN])crashDamage(hard,speed);assert.equal(hard.damage,unchanged);
});
test('continuous rail wear is time-step independent and stationary contact does not cause damage',()=>{
 const fine={damage:0},coarse={damage:0};
 for(let i=0;i<600;i++)scrapeDamage(fine,MAX_SPEED,1/60);
 for(let i=0;i<200;i++)scrapeDamage(coarse,MAX_SPEED,.05);
 assert.ok(Math.abs(fine.damage-coarse.damage)<1e-12);assert.ok(fine.damage>.25);
 const stopped={damage:0};for(let i=0;i<600;i++)scrapeDamage(stopped,0,FIXED_STEP);assert.equal(stopped.damage,0);
});
function endlessImpact(speed:number,lateral=false){
 const r=createRace();r.speed=speed;r.heading=roadHeading(0);r.traffic=r.traffic.slice(0,1);
 const rival=r.traffic[0];rival.driver=undefined;rival.speed=0;rival.distance=CAR_GAP+.01;rival.offset=rival.target=0;
 if(lateral){r.offset=-2.76;r.heading=roadHeading(0)+.03;rival.distance=0;rival.speed=speed;}
 stepRace(r,cruise,FIXED_STEP);return r;
}
function circuitImpact(speed:number){
 const r=createCircuitRun();r.phase='racing';r.elapsed=10;
 const rival=r.cars.find(c=>c.id!==0)!;r.cars=[r.player,rival];
 r.player.distance=0;r.player.offset=0;r.player.heading=circuitFrame(0).heading;r.player.speed=speed;
 rival.distance=CAR_GAP+.01;rival.offset=rival.target=0;rival.heading=circuitFrame(rival.distance).heading;rival.speed=0;
 stepCircuitRun(r,cruise,FIXED_STEP);return r;
}
test('real frontal impacts in both modes permanently lower motor top speed according to closing speed',()=>{
 for(const mode of ['endless','circuit']){
  const light=mode==='endless'?endlessImpact(6):circuitImpact(6),hard=mode==='endless'?endlessImpact(90):circuitImpact(90);
  const a='player' in light?light.player:light,b='player' in hard?hard.player:hard;
  assert.ok(damageFraction(a)>0,mode);assert.ok(damageFraction(b)>damageFraction(a)*10,mode);
  assert.ok(b.speed<=speedLimit(b));const loss=damageFraction(b);
  // Drive unobstructed without steering errors; the motor cannot repair damage.
  for(let i=0;i<900;i++){
   if('player' in hard){hard.cars=[hard.player];hard.player.offset=0;hard.player.heading=circuitFrame(hard.player.distance).heading;stepCircuitRun(hard,gas,FIXED_STEP);}
   else{hard.traffic=[];hard.boostLast=1e9;hard.padLast=Infinity;hard.offset=0;hard.heading=roadHeading(hard.distance,hard.courseSeed);stepRace(hard,gas,FIXED_STEP);}
  }
  assert.equal(damageFraction(b),loss);assert.ok(b.speed<=speedLimit(b)+1e-8);assert.ok(b.speed>speedLimit(b)-1);
 }
});
test('a fast glancing contact causes less damage than a hard frontal hit',()=>{
 const glance=endlessImpact(90,true),frontal=endlessImpact(90);
 assert.ok(damageFraction(glance)>0);assert.ok(damageFraction(glance)<damageFraction(frontal)/10);
});
test('guardrails damage both modes, scale by impact angle, and continued grinding adds wear',()=>{
 for(const mode of ['endless','circuit']){
  const hit=(angle:number)=>{
   if(mode==='endless'){
    const r=createRace();r.traffic=[];r.offset=PLAYER_LIMIT-.001;r.speed=90;r.heading=roadHeading(0)+angle;stepRace(r,cruise,FIXED_STEP);return r;
   }
   const r=createCircuitRun();r.phase='racing';r.cars=[r.player];r.player.distance=0;r.player.offset=PLAYER_LIMIT-.001;r.player.speed=90;r.player.heading=circuitFrame(0).heading+angle;stepCircuitRun(r,cruise,FIXED_STEP);return r;
  };
  const light=hit(.03),hard=hit(.6),a='player' in light?light.player:light,b='player' in hard?hard.player:hard;
  assert.ok(damageFraction(a)>0,mode);assert.ok(damageFraction(b)>damageFraction(a)*5,mode);
  const first=damageFraction(a);
  for(let i=0;i<120;i++){
   if('player' in light){light.player.speed=40;stepCircuitRun(light,{...gas,right:true},FIXED_STEP);}
   else{light.speed=40;stepRace(light,{...gas,right:true},FIXED_STEP);}
  }
  assert.ok(damageFraction(a)>first+.005,mode);
 }
});
test('damage survives pause/resume but a new race repairs the car in both modes',()=>{
 const r=circuitImpact(90),before=damageFraction(r.player);resumeCircuitRun(r);stepCircuitRun(r,gas,1);assert.equal(damageFraction(r.player),before);
 const endless=endlessImpact(90),damage=damageFraction(endless);stepRace(endless,gas,0);assert.equal(damageFraction(endless),damage);
 assert.equal(damageFraction(createCircuitRun().player),0);assert.equal(damageFraction(createRace()),0);
});
test('held contact does not repeatedly count a single frontal impact as new crashes',()=>{
 const r=endlessImpact(90);const first=damageFraction(r);
 for(let i=0;i<60;i++)stepRace(r,gas,FIXED_STEP);
 assert.equal(damageFraction(r),first);
 // A genuinely separated second crash still accumulates damage.
 r.traffic[0].contact=false;r.distance=r.traffic[0].distance-CAR_GAP-.01;r.offset=r.traffic[0].offset;r.heading=roadHeading(r.distance);r.speed=70;
 stepRace(r,gas,FIXED_STEP);assert.ok(damageFraction(r)>first);
});
test('boosts never stack above 400 km/h and fade back to normal, not a boosted base',()=>{
 const state=boostState();let speed=MAX_SPEED;
 for(let pad=0;pad<20;pad++){
  activateBoost(state,speed);assert.ok(state.boostTarget<=ABSOLUTE_TOP_SPEED);assert.ok(state.boostBase<=MAX_SPEED);
  for(let i=0;i<30;i++){speed=advanceBoost(state,speed,FIXED_STEP);assert.ok(speed<=ABSOLUTE_TOP_SPEED);}
 }
 for(let i=0;i<360;i++)speed=advanceBoost(state,speed,FIXED_STEP);
 assert.equal(state.boostPhase,'idle');assert.equal(speed,MAX_SPEED);
 const damaged={damage:.25},boost=boostState();activateBoost(boost,speedLimit(damaged),speedLimit(damaged,ABSOLUTE_TOP_SPEED),speedLimit(damaged));
 assert.equal(boost.boostTarget,speedLimit(damaged,ABSOLUTE_TOP_SPEED));
});

test('real pad crossings cap the player and AI at 400 km/h, including chained boosts',async()=>{
 const {boostPadsBetween}=await import('../src/lib/boost-layout.ts');
 const r=createRace();r.traffic=[];
 for(const pad of boostPadsBetween(r.courseSeed,0,5000)){
  r.distance=pad.distance-.001;r.offset=pad.offset;r.heading=roadHeading(r.distance,r.courseSeed);r.speed=ABSOLUTE_TOP_SPEED-.1;
  stepRace(r,cruise,FIXED_STEP);assert.equal(r.boostTarget,ABSOLUTE_TOP_SPEED);
  const nextId=r.boostLast;r.boostLast=1e9;
  for(let i=0;i<30;i++){r.offset=0;r.heading=roadHeading(r.distance,r.courseSeed);stepRace(r,cruise,FIXED_STEP);assert.ok(r.speed<=ABSOLUTE_TOP_SPEED);}
  r.boostLast=nextId;
 }
 const ai=createRace(),rival=ai.traffic[0],pad=boostPadsBetween(ai.courseSeed,0,600)[0];ai.traffic=[rival];
 rival.distance=pad.distance-.001;rival.offset=rival.target=pad.offset;rival.speed=MAX_SPEED;rival.driver=undefined;
 stepRace(ai,cruise,FIXED_STEP);assert.equal(rival.boost!.boostTarget,ABSOLUTE_TOP_SPEED);
 for(let i=0;i<100;i++){stepRace(ai,cruise,FIXED_STEP);assert.ok((rival.boost?.speed??rival.speed)<=ABSOLUTE_TOP_SPEED);}
});
test('real boosts respect damage and cannot restore the healthy top speed after fading',async()=>{
 const {boostPadsBetween}=await import('../src/lib/boost-layout.ts');const r=createRace();r.damage=.25;r.traffic=[];
 const pad=boostPadsBetween(r.courseSeed,0,600)[0];r.distance=pad.distance-.001;r.offset=pad.offset;r.speed=speedLimit(r);r.heading=roadHeading(r.distance,r.courseSeed);
 stepRace(r,cruise,FIXED_STEP);assert.equal(r.boostTarget,speedLimit(r,ABSOLUTE_TOP_SPEED));r.boostLast=1e9;
 for(let i=0;i<600;i++){r.offset=0;r.heading=roadHeading(r.distance,r.courseSeed);stepRace(r,gas,FIXED_STEP);assert.ok(r.speed<=speedLimit(r,ABSOLUTE_TOP_SPEED)+1e-8);}
 assert.equal(r.boostPhase,'idle');assert.equal(r.speed,speedLimit(r));
});
