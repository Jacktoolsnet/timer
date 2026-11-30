import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCircuitRun,stepCircuitRun} from '../src/lib/circuit-run.ts';
import {circuitFrame,CIRCUIT_LENGTH} from '../src/lib/circuit-course.ts';
import {emptyControls,FIXED_STEP,PLAYER_LIMIT,CAR_GAP,CAR_WIDTH,MAX_SPEED} from '../src/lib/race-engine.ts';
function pile(side:number,distance:number,abreast=false,penetration=0){
 const run=createCircuitRun();run.phase='racing';run.elapsed=30;
 const rivals=run.cars.filter(c=>c.id!==0).slice(0,3);run.cars=[...rivals,run.player];run.player.distance=distance-100;run.player.offset=-side*PLAYER_LIMIT;
 rivals.forEach((c,i)=>{
  c.distance=distance-(abreast?0:i*(CAR_GAP-penetration));c.offset=side*(PLAYER_LIMIT-(abreast?i*(CAR_WIDTH-penetration):0));
  c.speed=0;c.heading=circuitFrame(c.distance).heading;c.steering=side*.2;
 });return {run,rivals};
}
for(const side of [-1,1])for(const distance of [600,CIRCUIT_LENGTH+1])for(const abreast of [false,true]){
 test(`three AI cars recover from ${abreast?'side-by-side':'nose-to-tail'} rail jam, side ${side}, distance ${distance.toFixed(0)}`,()=>{
  const {run,rivals}=pile(side,distance,abreast,.001),start=rivals.map(c=>c.distance);
  for(let i=0;i<45/FIXED_STEP;i++){
   const old=rivals.map(c=>({distance:c.distance,offset:c.offset}));stepCircuitRun(run,emptyControls(),FIXED_STEP);
   rivals.forEach((c,j)=>{
    assert.ok(Number.isFinite(c.distance)&&Math.abs(c.offset)<=PLAYER_LIMIT);
    assert.ok(Math.abs(c.offset-old[j].offset)<=MAX_SPEED*FIXED_STEP+.001,'no lateral teleport');
    assert.ok(Math.abs(c.distance-old[j].distance)<=MAX_SPEED*2.5*FIXED_STEP+.001,'ordinary physical movement only');
   });
  }
  assert.ok(rivals.every((c,i)=>c.distance-start[i]>150),JSON.stringify(rivals.map(c=>({id:c.id,d:c.distance,o:c.offset,v:c.speed,ai:c.ai}))));
  assert.ok(rivals.every(c=>Math.abs(c.offset)<PLAYER_LIMIT-.5));assert.equal(run.collisions,0);
 });
}

for(const side of [-1,1])test(`boxed-in rail queue makes turning room without hitting the player, side ${side}`,()=>{
 const run=createCircuitRun();run.phase='racing';run.elapsed=30;
 const rivals=run.cars.filter(c=>c.id!==0).slice(0,3);run.cars=[...rivals,run.player];
 const positions=[2807.551039809746,2801.2569939308923,2791.9010690150903];
 const offsets=[6.822863914305344,7.200297211529687,7.098309206077829];
 const headings=[-2.020883663061187,-1.6359621313793562,-1.399375053380398];
 rivals.forEach((c,i)=>{c.distance=positions[i];c.offset=side*offsets[i];const tangent=circuitFrame(c.distance).heading;c.heading=tangent-side*(headings[i]-tangent);c.speed=[.10962249641306698,.8527579440269619,2.050176673801616][i];});
 run.player.distance=positions[0]+12;run.player.offset=side*5.8;run.player.heading=circuitFrame(run.player.distance).heading;
 let backed=false;const reversed=[0,0,0];
 for(let i=0;i<60/FIXED_STEP;i++){
  const before=rivals.map(c=>({distance:c.distance,offset:c.offset}));stepCircuitRun(run,emptyControls(),FIXED_STEP);
  for(let a=0;a<run.cars.length;a++)for(let b=a+1;b<run.cars.length;b++){
   const x=run.cars[a],y=run.cars[b],gap=((x.distance-y.distance+CIRCUIT_LENGTH/2)%CIRCUIT_LENGTH+CIRCUIT_LENGTH)%CIRCUIT_LENGTH-CIRCUIT_LENGTH/2;
   assert.ok(Math.abs(x.offset-y.offset)>=CAR_WIDTH-.02||Math.abs(gap)>=CAR_GAP-.02,'cars remain solid while manoeuvring');
  }
  rivals.forEach((c,j)=>{backed ||= Boolean(c.reversing);reversed[j]+=Math.max(0,before[j].distance-c.distance);if(c.reversing)assert.ok(c.speed<=3);assert.ok(Math.abs(c.distance-before[j].distance)<=MAX_SPEED*2.5*FIXED_STEP+.001);assert.ok(Math.abs(c.offset-before[j].offset)<=MAX_SPEED*FIXED_STEP+.001);});
 }
 assert.ok(reversed.every(m=>m<=18.5),'backing distance is bounded, not an endless reverse loop');
 assert.ok(backed,'a boxed-in nose requires a checked, low-speed reversing manoeuvre');
 assert.equal(run.collisions,0,'recovery must not ram the stationary player');
 assert.ok(rivals.every((c,i)=>c.distance-positions[i]>150),JSON.stringify(rivals.map(c=>({d:c.distance,o:c.offset,v:c.speed,ai:c.ai}))));
});

test('reversing brakes to a standstill before changing gear and is limited to walking pace',async()=>{
 const {moveCircuitCar}=await import('../src/lib/circuit-motion.ts');
 const run=createCircuitRun(),car=run.cars[0];car.speed=20;
 const input={...emptyControls(),gas:true,reverse:true};
 moveCircuitCar(car,input,FIXED_STEP);assert.ok(!car.reversing);assert.ok(car.speed<20&&car.speed>19);
 for(let i=0;i<120;i++)moveCircuitCar(car,input,FIXED_STEP);
 assert.equal(car.reversing,true);assert.ok(car.speed<=3);
 const distance=car.distance;moveCircuitCar(car,input,FIXED_STEP);assert.ok(car.distance<distance);
 moveCircuitCar(run.player,{...emptyControls(),gas:true},FIXED_STEP);assert.ok(!run.player.reversing,'ordinary player throttle remains forward');
});

test('solid contacts allow separation but never deeper penetration or driving through a car',async()=>{
 const {circuitContact}=await import('../src/lib/circuit-motion.ts');
 assert.equal(circuitContact(CAR_WIDTH-.001,0,CAR_WIDTH+.01,0),null);
 assert.ok(circuitContact(CAR_WIDTH-.001,0,CAR_WIDTH-.01,0));
 assert.equal(circuitContact(0,-CAR_GAP+.001,0,-CAR_GAP-.01),null);
 assert.ok(circuitContact(0,-CAR_GAP+.001,0,-CAR_GAP+.1));
 assert.ok(circuitContact(0,-CAR_GAP-1,0,CAR_GAP+1));
});

test('a fully boxed-in recovery waits when reversing is also blocked',async()=>{
 const {planCircuitRecovery}=await import('../src/lib/circuit-recovery.ts');
 const {run,rivals}=pile(1,600);const car=rivals[0];
 run.player.distance=car.distance+7;run.player.offset=car.offset;run.player.heading=circuitFrame(run.player.distance).heading;
 rivals[1].distance=car.distance-7;rivals[1].offset=car.offset;
 const snapshot=JSON.stringify(run.cars);
 const plan=planCircuitRecovery(car,run.cars,{started:30,origin:600,backed:0,lastDistance:600},new Map());
 assert.equal(plan.input.gas,false);assert.equal(plan.input.reverse,false);assert.equal(JSON.stringify(run.cars),snapshot,'planning cannot move cars');
});

test('resume countdown freezes a reversing recovery and it cannot farm a lap',()=>{
 const run=createCircuitRun();run.phase='racing';run.elapsed=30;
 const car=run.cars[0];run.cars=[car,run.player];run.player.distance=-100;run.player.offset=-8;
 car.distance=CIRCUIT_LENGTH-.01;car.heading=circuitFrame(car.distance).heading;car.speed=3;car.reversing=true;car.gates=3;
 car.ai={gridOffset:0,goal:0,target:0,commitUntil:0,mode:'recover',recovery:{started:30,origin:car.distance,backed:0,lastDistance:car.distance,backUntil:car.distance-8}};
 for(let i=0;i<60;i++)stepCircuitRun(run,emptyControls(),FIXED_STEP);
 assert.equal(car.gates,3);assert.equal(car.lapTimes.length,0);assert.ok(car.distance<CIRCUIT_LENGTH-1);
 run.phase='countdown';run.countdown=3;const snapshot=JSON.stringify(run.cars),elapsed=run.elapsed;
 stepCircuitRun(run,emptyControls(),1);assert.equal(JSON.stringify(run.cars),snapshot);assert.equal(run.elapsed,elapsed);
});

test('a car half a lap away is not mistaken for an obstacle crossing the recovery path',async()=>{
 const {planCircuitRecovery}=await import('../src/lib/circuit-recovery.ts');
 const run=createCircuitRun(),[car,other]=run.cars;
 car.distance=600;car.offset=0;car.speed=0;car.heading=circuitFrame(car.distance).heading;
 other.distance=600+CIRCUIT_LENGTH/2-50;other.offset=0;other.speed=40;other.heading=circuitFrame(other.distance).heading;
 const plan=planCircuitRecovery(car,[car,other],{started:30,origin:600,backed:0,lastDistance:600},new Map());
 assert.equal(plan.safe,true);assert.equal(plan.input.gas,true);assert.equal(plan.input.reverse,false);
});

test('recovery still detects a stationary obstacle immediately across the lap seam',async()=>{
 const {planCircuitRecovery}=await import('../src/lib/circuit-recovery.ts');
 const run=createCircuitRun(),car=run.cars[0];
 car.distance=CIRCUIT_LENGTH-5;car.offset=7.2;car.speed=0;car.heading=circuitFrame(car.distance).heading;
 run.player.distance=3;run.player.offset=5.8;run.player.heading=circuitFrame(3).heading;
 const plan=planCircuitRecovery(car,[car,run.player],{started:30,origin:car.distance,backed:0,lastDistance:car.distance},new Map());
 assert.equal(plan.safe,true);assert.equal(plan.input.reverse,true,'first make room instead of driving into the player over the finish line');
});
