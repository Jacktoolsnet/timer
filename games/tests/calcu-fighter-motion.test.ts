import test from 'node:test';
import assert from 'node:assert/strict';
import {FIGHTER_MOVES,FIGHTER_BONES,DOJO_MOVE_IDS,fighterDojoMoveOrder,fighterMoveOrder,fighterMove,fighterPose,fighterBagReaction,fighterIK,fighterCombatEvents,fighterFinishEvents,fighterFinishStage,type FighterScene} from '../src/lib/calcu-fighter-motion.ts';
const scene:FighterScene={mode:'attack',progress:0,playerAttacks:true,move:0,time:1200,reduced:false};
test('twenty-four distinct moves are shuffled without repeats; combos have ordered, bounded visual/audio contacts',()=>{
 assert.equal(FIGHTER_MOVES.length,24);assert.equal(new Set(FIGHTER_MOVES.map(m=>m.id)).size,24);
 const signatures=new Set(FIGHTER_MOVES.map(m=>JSON.stringify([m.jump,m.turns,m.duck,m.strikes])));assert.equal(signatures.size,24);
 for(const random of [()=>0,()=>.9999,()=>.37])assert.deepEqual([...fighterMoveOrder(random)].sort((a,b)=>a-b),FIGHTER_MOVES.map((_,i)=>i));
 assert.ok(FIGHTER_MOVES.some(m=>m.turns));assert.ok(FIGHTER_MOVES.some(m=>m.jump>70));assert.ok(FIGHTER_MOVES.filter(m=>m.strikes.length>1).length>=5);
 for(let i=0;i<FIGHTER_MOVES.length;i++){
  const events=fighterCombatEvents(i);assert.equal(events.filter(e=>e.kind==='impact').length,FIGHTER_MOVES[i].throw?0:FIGHTER_MOVES[i].strikes.length);
  assert.ok(events.every((e,n)=>e.at>0&&e.at<1&&(!n||e.at>=events[n-1].at)));
  assert.ok(events.filter(e=>e.kind==='swing').every((e,n)=>e.at<FIGHTER_MOVES[i].strikes[n].at));
 }
 assert.equal(fighterMove(24),FIGHTER_MOVES[0]);assert.equal(fighterMove(-1),FIGHTER_MOVES[23]);
});
test('elbows and knees keep both bone lengths even for unreachable or coincident targets',()=>{
 for(const target of [{x:0,y:0},{x:1,y:0},{x:10000,y:5},{x:-50,y:-40}])for(const bend of [-1,1]){
  const limb=fighterIK({x:0,y:0},target,61,65,bend);
  assert.ok(Math.abs(Math.hypot(limb.joint.x,limb.joint.y)-61)<1e-6);
  assert.ok(Math.abs(Math.hypot(limb.end.x-limb.joint.x,limb.end.y-limb.joint.y)-65)<1e-6);
 }
});
test('all twenty-four motion paths and their reactions are finite, articulated and land back in a guard stance',()=>{
 for(let move=0;move<FIGHTER_MOVES.length;move++)for(const attacker of [true,false])for(let n=0;n<=100;n++){
  const p=fighterPose({...scene,move,progress:n/100},attacker);
  for(const point of [p.hip,p.head,p.shoulder,p.offset,...Object.values(p.limbs).flatMap(l=>[l.start,l.joint,l.end])])assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Math.abs(point.x)<1000&&Math.abs(point.y)<600);
  for(const [name,l] of Object.entries(p.limbs)){
   const arm=name.endsWith('Arm');assert.ok(Math.abs(Math.hypot(l.joint.x-l.start.x,l.joint.y-l.start.y)-(arm?FIGHTER_BONES.armUpper:FIGHTER_BONES.legUpper))<1e-6);
   assert.ok(Math.abs(Math.hypot(l.end.x-l.joint.x,l.end.y-l.joint.y)-(arm?FIGHTER_BONES.armLower:FIGHTER_BONES.legLower))<1e-6);
  }
  if(n===100){assert.ok(Math.abs(p.offset.y)<1e-8);assert.ok(Math.abs(p.offset.x)<1e-8);}
 }
});
test('thinking has footwork, breathing and guard motion; reduced motion is static and never jumps or spins',()=>{
 const idle={...scene,mode:'idle' as const};const first=fighterPose(idle,true),later=fighterPose({...idle,time:1900},true);
 assert.notDeepEqual(first.hip,later.hip);assert.notDeepEqual(first.limbs.frontArm.end,later.limbs.frontArm.end);assert.notDeepEqual(first.limbs.frontLeg.end,later.limbs.frontLeg.end);
 for(let move=0;move<FIGHTER_MOVES.length;move++){
  const reduced={...scene,move,reduced:true},a=fighterPose(reduced,true),b=fighterPose({...reduced,time:99999,progress:.9},true);
  assert.deepEqual(a,b);assert.equal(a.offset.y,0);assert.equal(a.roll,0);
 }
});
test('direct and parry finales have three contacts, then a mat landing; only counter finales start with a block',()=>{
 for(const counter of [false,true]){
  const events=fighterFinishEvents(counter),hits=events.filter(e=>e.kind==='impact');assert.equal(hits.length,3);assert.equal(events.filter(e=>e.kind==='block').length,counter?1:0);assert.ok(events.every((e,i)=>e.at>0&&e.at<1&&(!i||e.at>=events[i-1].at)));
  assert.ok(events.find(e=>e.kind==='land')!.at>hits[2].at);assert.equal(fighterFinishStage(1,counter),'settled');
  if(counter){assert.equal(fighterFinishStage(.17,true),'block');assert.ok(fighterPose({...scene,mode:'finish',finishCounter:true,progress:.17},true).guard>.8);assert.ok(events.find(e=>e.kind==='block')!.at<hits[0].at);}
 }
});
test('both final outcomes remain articulated, the loser settles at floor height and reduced-motion finales are static',()=>{
 for(const counter of [false,true])for(const winner of [false,true]){
  const finish={...scene,mode:'finish' as const,finishCounter:counter};
  for(let n=0;n<=100;n++){
   const p=fighterPose({...finish,progress:n/100},winner);for(const point of [p.hip,p.head,p.shoulder,p.offset,...Object.values(p.limbs).flatMap(l=>[l.start,l.joint,l.end])])assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y));
   for(const [name,l] of Object.entries(p.limbs)){const arm=name.endsWith('Arm');assert.ok(Math.abs(Math.hypot(l.joint.x-l.start.x,l.joint.y-l.start.y)-(arm?FIGHTER_BONES.armUpper:FIGHTER_BONES.legUpper))<1e-6);assert.ok(Math.abs(Math.hypot(l.end.x-l.joint.x,l.end.y-l.joint.y)-(arm?FIGHTER_BONES.armLower:FIGHTER_BONES.legLower))<1e-6);}
  }
  const rest=fighterPose({...finish,progress:1},winner);assert.equal(rest.fallen,winner?0:1);assert.equal(rest.roll,winner?0:-Math.PI/2);
  if(!winner){const headBottom=rest.offset.y+rest.hip.y-(rest.head.x-rest.hip.x)+54;assert.ok(Math.abs(headBottom)<.001);}
  assert.deepEqual(fighterPose({...finish,reduced:true,progress:.05,time:1000},winner),fighterPose({...finish,reduced:true,progress:.95,time:90000},winner));
 }
});


test('Dojo uses single hand strikes; the bag responds only to a correct contact and mistakes never cause recoil',()=>{
 for(const move of DOJO_MOVE_IDS){
  const profile=fighterMove(move);assert.equal(profile.strikes.length,1);assert.ok(profile.strikes[0].limb.endsWith('Arm'));assert.equal(profile.jump,0);assert.equal(profile.turns,0);
  const base={...scene,training:true,move,playerAttacks:true};
  assert.equal(fighterBagReaction({...base,progress:profile.strikes[0].at-.01}),0);assert.notEqual(fighterBagReaction({...base,progress:profile.strikes[0].at+.1}),0);assert.equal(fighterBagReaction({...base,progress:1}),0);
  for(const progress of [0,.3,.5,.75,1]){
   assert.equal(fighterBagReaction({...base,progress,playerAttacks:false}),0);assert.equal(fighterBagReaction({...base,progress,reduced:true}),0);assert.equal(fighterBagReaction({...base,progress,mode:'idle'}),0);
   const wrong={...base,progress,playerAttacks:false};assert.deepEqual(fighterPose(wrong,false),fighterPose({...wrong,mode:'idle'},false));
  }
 }
 assert.equal(fighterBagReaction({...scene,progress:.6}),0);
});


test('guard keeps fists at chin height, elbows below shoulders and both feet planted',()=>{
 for(const time of [0,500,1300,5000]){
  const p=fighterPose({...scene,mode:'idle',time},true);
  for(const name of ['frontArm','backArm'] as const){
   const l=p.limbs[name];assert.ok(l.end.y<p.shoulder.y-15);assert.ok(l.end.y>p.head.y);
   assert.ok(l.joint.y>l.start.y+15);assert.ok(Math.abs(l.joint.x-p.shoulder.x)<48);
  }
  assert.ok(Math.abs(p.limbs.frontLeg.end.y+7)<1e-8);assert.ok(Math.abs(p.limbs.backLeg.end.y+7)<1e-8);
 }
});
test('Dojo rotates six single punches without adjacent repeats and never uses throws or kicks',()=>{
 for(const random of [()=>0,()=>.9999,()=>.37]){
  const deck=fighterDojoMoveOrder(random);assert.equal(deck.length,10);assert.equal(new Set(deck.slice(0,6)).size,6);
  deck.forEach((move,i)=>{assert.ok(DOJO_MOVE_IDS.includes(move as typeof DOJO_MOVE_IDS[number]));assert.ok(!i||move!==deck[i-1]);assert.equal(fighterMove(move).throw,undefined);});
 }
});
test('the other hand stays in guard during every single punch or kick',()=>{
 for(const [move,profile] of FIGHTER_MOVES.entries()){
  if(profile.throw||profile.strikes.length!==1)continue;
  const strike=profile.strikes[0],p=fighterPose({...scene,move,progress:strike.at},true);
  for(const name of ['frontArm','backArm'] as const)if(name!==strike.limb){
   assert.ok(p.limbs[name].end.y<p.shoulder.y-15);assert.ok(p.limbs[name].joint.y>p.shoulder.y);
  }
 }
});
test('paired throws establish grip, lift or reap, land once and recover without a face-hit cue',()=>{
 for(const move of [22,23]){
  const events=fighterCombatEvents(move);assert.deepEqual(events.map(e=>e.kind),['block','swing','land']);
  const deck=fighterMoveOrder(()=>.37);assert.ok(!fighterMove(deck[0]).throw);assert.ok(deck.slice(1,9).some(i=>fighterMove(i).throw));
  const flight=fighterPose({...scene,move,progress:.53},false),landing=fighterPose({...scene,move,progress:.80},false),rest=fighterPose({...scene,move,progress:1},false);
  assert.ok(flight.offset.y<0);assert.ok(Math.abs(flight.roll)>.4);assert.ok(landing.fallen>.95);assert.equal(rest.fallen,0);assert.ok(Math.abs(rest.roll)<1e-8);
  assert.deepEqual(fighterPose({...scene,move,reduced:true,progress:.1},false),fighterPose({...scene,move,reduced:true,progress:.8,time:99999},false));
 }
});


test('throw contacts are grounded by their landing cue, with no foot or knee sinking through the mat',()=>{
 for(const move of [22,23])for(const attacker of [true,false])for(let n=0;n<=100;n++){
  const p=fighterPose({...scene,move,progress:n/100},attacker),worldY=(v:{x:number;y:number})=>p.offset.y+p.hip.y+(v.x-p.hip.x)*Math.sin(p.roll)+(v.y-p.hip.y)*Math.cos(p.roll);
  const bottom=Math.max(worldY(p.head)+54,worldY(p.hip)+16,...Object.entries(p.limbs).flatMap(([name,l])=>[worldY(l.joint)+12,worldY(l.end)+(name.endsWith('Arm')?24:Math.abs(Math.sin(p.roll))*38+Math.abs(Math.cos(p.roll))*7)]));
  assert.ok(bottom<1e-7,`move ${move}, progress ${n}, below floor by ${bottom}`);
  if(n===70&&!attacker)assert.ok(Math.abs(bottom)<1e-7);
 }
});
