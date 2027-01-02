import test from 'node:test';
import {fighterRandom} from '../src/lib/calcu-fighter-engine.ts';
import assert from 'node:assert/strict';
import {FIGHTER_MOVES,FIGHTER_BONES,DUEL_MOVE_IDS,DOJO_TECHNIQUES,DOJO_MOVE_IDS,fighterDojoMoveOrder,fighterMoveOrder,fighterMove,fighterPose,fighterBagReaction,fighterBagMotion,fighterStrikePoint,fighterIK,fighterCombatEvents,fighterFinishEvents,fighterFinishStage,FIGHTER_CEREMONY_MS,FIGHTER_CEREMONY_TIMING as CEREMONY,type FighterScene} from '../src/lib/calcu-fighter-motion.ts';
const scene:FighterScene={mode:'attack',progress:0,playerAttacks:true,move:0,time:1200,reduced:false};
test('the shared move catalog keeps 24 Duel profiles and adds bag techniques without changing the Duel deck; combos have ordered, bounded visual/audio contacts',()=>{
 assert.equal(FIGHTER_MOVES.length,28);assert.equal(new Set(FIGHTER_MOVES.map(m=>m.id)).size,28);
 const signatures=new Set(FIGHTER_MOVES.map(m=>JSON.stringify([m.jump,m.turns,m.duck,m.strikes])));assert.equal(signatures.size,28);
 for(const random of [()=>0,()=>.9999,()=>.37])assert.deepEqual([...fighterMoveOrder(random)].sort((a,b)=>a-b),DUEL_MOVE_IDS);
 assert.ok(FIGHTER_MOVES.some(m=>m.turns));assert.ok(FIGHTER_MOVES.some(m=>m.jump>70));assert.ok(FIGHTER_MOVES.filter(m=>m.strikes.length>1).length>=5);
 for(let i=0;i<FIGHTER_MOVES.length;i++){
  const events=fighterCombatEvents(i);assert.equal(events.filter(e=>e.kind==='impact').length,FIGHTER_MOVES[i].throw?0:FIGHTER_MOVES[i].strikes.length);
  assert.ok(events.every((e,n)=>e.at>0&&e.at<1&&(!n||e.at>=events[n-1].at)));
  assert.ok(events.filter(e=>e.kind==='swing').every((e,n)=>e.at<FIGHTER_MOVES[i].strikes[n].at));
 }
 assert.equal(fighterMove(28),FIGHTER_MOVES[0]);assert.equal(fighterMove(-1),FIGHTER_MOVES[27]);
});
test('elbows and knees keep both bone lengths even for unreachable or coincident targets',()=>{
 for(const target of [{x:0,y:0},{x:1,y:0},{x:10000,y:5},{x:-50,y:-40}])for(const bend of [-1,1]){
  const limb=fighterIK({x:0,y:0},target,61,65,bend);
  assert.ok(Math.abs(Math.hypot(limb.joint.x,limb.joint.y)-61)<1e-6);
  assert.ok(Math.abs(Math.hypot(limb.end.x-limb.joint.x,limb.end.y-limb.joint.y)-65)<1e-6);
 }
});
test('all motion paths and their reactions are finite, articulated and land back in a guard stance',()=>{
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


test('all 18 Dojo techniques have contact-driven bag motion; mistakes never move the bag or cause recoil',()=>{
 assert.equal(DOJO_MOVE_IDS.length,18);assert.equal(DOJO_MOVE_IDS.filter(i=>fighterMove(i).strikes.length===1).length,12);assert.equal(DOJO_MOVE_IDS.filter(i=>fighterMove(i).strikes.length>1).length,6);
 for(const move of DOJO_MOVE_IDS){
  const profile=fighterMove(move);assert.equal(profile.throw,undefined);const base={...scene,training:true,move,playerAttacks:true};
  assert.equal(fighterBagReaction({...base,progress:profile.strikes[0].at-.01}),0);assert.notEqual(fighterBagReaction({...base,progress:profile.strikes[0].at+.1}),0);assert.equal(fighterBagReaction({...base,progress:1}),0);
  for(const progress of [0,.3,.5,.75,1]){
   assert.equal(fighterBagReaction({...base,progress,playerAttacks:false}),0);assert.equal(fighterBagReaction({...base,progress,reduced:true}),0);assert.equal(fighterBagReaction({...base,progress,mode:'idle'}),0);
   const wrong=fighterPose({...base,progress,playerAttacks:false},false);assert.equal(wrong.recoil,0);assert.equal(wrong.fallen,0);assert.deepEqual(wrong.offset,{x:0,y:0});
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
test('every belt alternates hands, feet and combinations; harder techniques unlock gradually without repeats',()=>{
 for(let belt=0;belt<9;belt++)for(const random of [()=>0,()=>.9999,()=>.37]){
  const deck=fighterDojoMoveOrder(random,belt),eligible=DOJO_TECHNIQUES.filter(t=>t.minBelt<=belt);assert.equal(deck.length,10);
  assert.deepEqual(deck.slice(0,3).map(i=>DOJO_TECHNIQUES.find(t=>t.move===i)!.kind),['hand','kick','combo']);
  assert.equal(new Set(deck.slice(0,Math.min(10,eligible.length))).size,Math.min(10,eligible.length));
  deck.forEach((move,i)=>{assert.ok(eligible.some(t=>t.move===move));assert.ok(!i||move!==deck[i-1]);assert.equal(fighterMove(move).throw,undefined);});
 }
 assert.ok(!fighterDojoMoveOrder(()=>.37,0).some(i=>fighterMove(i).jump||fighterMove(i).turns));
 assert.ok(DOJO_TECHNIQUES.some(t=>t.minBelt>0&&fighterMove(t.move).jump>0));assert.ok(DOJO_TECHNIQUES.some(t=>t.minBelt>0&&fighterMove(t.move).turns>0));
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


test('Dojo contacts reach the bag at different heights, including the actual bent knee rather than the foot',()=>{
 for(const move of DOJO_MOVE_IDS){
  const profile=fighterMove(move);
  for(const hit of profile.strikes){
   const base={...scene,move,training:true,progress:hit.at,time:0},p=fighterPose(base,true),point=fighterStrikePoint(p,hit),motion=fighterBagMotion(base),width=1-motion.depth*.1-(1-Math.cos(motion.twist))*.1;
   const surface=300-57*width/Math.cos(motion.swing)+(point.y+p.offset.y+420)*Math.tan(motion.swing),radius=hit.contact==='knee'?12:hit.limb.endsWith('Arm')?27:37;
   assert.ok(Math.abs(-245+p.offset.x+point.x+radius-surface-7)<1e-6,profile.id);
   assert.ok(point.y+p.offset.y>-300&&point.y+p.offset.y<-60,`${profile.id}: contact must meet the bag, not the chains or air`);
   if(hit.contact==='knee')assert.notEqual(point,p.limbs[hit.limb].end);
  }
  for(let n=0;n<=100;n++){
   const p=fighterPose({...scene,move,training:true,progress:n/100},true);for(const l of Object.values(p.limbs))for(const point of [l.start,l.joint,l.end])assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y));
   if(n===100){assert.ok(Math.abs(p.offset.x)<1e-8);assert.ok(Math.abs(p.offset.y)<1e-8);}
  }
 }
});
test('each combo contact creates a fresh bag glow and lateral hits twist more than straight punches',()=>{
 const combo={...scene,training:true,move:5},hits=fighterMove(5).strikes;
 for(const hit of hits)assert.equal(fighterBagMotion({...combo,progress:hit.at}).glow,1);
 assert.notEqual(fighterBagMotion({...combo,progress:hits[1].at+.08}).swing,fighterBagMotion({...combo,move:0,progress:hits[1].at+.08}).swing);
 assert.ok(fighterBagMotion({...combo,move:2,progress:.56}).twist>fighterBagMotion({...combo,move:0,progress:.54}).twist*3);
 assert.ok(fighterBagMotion({...combo,move:24,progress:.57}).hitY>fighterBagMotion({...combo,move:0,progress:.54}).hitY);
});
test('wrong Dojo answers lower head and hands briefly, then return to guard; reduced motion uses one still expression',()=>{
 const base={...scene,training:true,playerAttacks:false,mode:'disappointed' as const,time:0},idle=fighterPose({...base,mode:'idle'},false),sad=fighterPose({...base,progress:.4},false),end=fighterPose({...base,progress:1},false);
 assert.equal(sad.disappointment,1);assert.ok(sad.head.y>idle.head.y+20);assert.ok(sad.headTilt!>.25);assert.equal(sad.guard,0);
 for(const name of ['frontArm','backArm'] as const)assert.ok(sad.limbs[name].end.y>sad.shoulder.y+80);
 assert.equal(end.disappointment,0);assert.deepEqual(end.head,idle.head);assert.equal(end.guard,1);assert.equal(sad.recoil,0);assert.equal(sad.fallen,0);
 assert.deepEqual(fighterPose({...base,reduced:true,progress:.05,time:1000},false),fighterPose({...base,reduced:true,progress:.95,time:90000},false));
});


test('all 18 Dojo sequences are reachable across seeds, and restoring a seed/belt recreates exactly the same deck',()=>{
 const seen=new Set<number>();for(let seed=0;seed<200;seed++){
  const a=fighterDojoMoveOrder(fighterRandom(Math.imul(seed+1,0x9e3779b9)),8),b=fighterDojoMoveOrder(fighterRandom(Math.imul(seed+1,0x9e3779b9)),8);assert.deepEqual(a,b);a.forEach(i=>seen.add(i));
 }
 assert.deepEqual([...seen].sort((a,b)=>a-b),[...DOJO_MOVE_IDS].sort((a,b)=>a-b));
 assert.ok(fighterBagMotion({...scene,training:true,move:26,progress:.4}).twist<0);
});


test('a roundkick combination uses the same ankle orientation as a single roundhouse',()=>{
 const single=fighterPose({...scene,move:10,progress:.5,training:true},true),combo=fighterPose({...scene,move:26,progress:.66,training:true},true);assert.equal(single.feet!.frontLeg,-.6);assert.equal(combo.feet!.frontLeg,single.feet!.frontLeg);
});

test('referee and master remain articulated; awards attach the new band only after the presentation gesture',async()=>{
 const {fighterRefereePose,fighterRefereePoint,fighterCeremonyPoses}=await import('../src/lib/calcu-fighter-motion.ts');
 for(let n=0;n<=100;n++){
  const s={...scene,mode:'judging' as const,exam:true,progress:n/100},ceremony=fighterCeremonyPoses({...s,mode:'ceremony'});
  assert.equal(ceremony.attached,n/100*FIGHTER_CEREMONY_MS>=CEREMONY.attach);
  for(const p of [fighterRefereePose(s),ceremony.player,ceremony.master,ceremony.opponent])for(const [name,l] of Object.entries(p.limbs)){
   assert.ok(Number.isFinite(l.joint.x)&&Number.isFinite(l.joint.y));assert.ok(Math.abs(Math.hypot(l.joint.x-l.start.x,l.joint.y-l.start.y)-(name.endsWith('Arm')?48:79))<1e-6);assert.ok(Math.abs(Math.hypot(l.end.x-l.joint.x,l.end.y-l.joint.y)-(name.endsWith('Arm')?58:81))<1e-6);
  }
 }
 assert.equal(fighterRefereePoint({...scene,mode:'judging',exam:true,progress:.6}),1);assert.equal(fighterRefereePoint({...scene,mode:'judging',exam:false,progress:.6}),0);
 assert.deepEqual(fighterCeremonyPoses({...scene,reduced:true,progress:.1}),fighterCeremonyPoses({...scene,reduced:true,progress:.9,time:99999}));
});

test('referee faces the camera symmetrically and mirrors low, horizontal and raised hand signals to the correct fighter',async()=>{
 const {fighterRefereePose,fighterRefereeGesture}=await import('../src/lib/calcu-fighter-motion.ts');
 const idle=fighterRefereePose({...scene,mode:'idle',exam:true});assert.equal(idle.hip.x,0);assert.equal(idle.shoulder.x,0);assert.equal(idle.head.x,0);assert.equal(idle.headTilt,0);assert.equal(idle.guard,0);
 for(const [a,b] of [['frontArm','backArm'],['frontLeg','backLeg']] as const)for(const part of ['start','joint','end'] as const){assert.ok(Math.abs(idle.limbs[a][part].x+idle.limbs[b][part].x)<1e-8);assert.ok(Math.abs(idle.limbs[a][part].y-idle.limbs[b][part].y)<1e-8);}
 for(const [move,gesture] of [[0,'low'],[8,'level'],[14,'raised']] as const){
  const left=fighterRefereePose({...scene,mode:'judging',exam:true,move,progress:.6,playerAttacks:true}),right=fighterRefereePose({...scene,mode:'judging',exam:true,move,progress:.6,playerAttacks:false});assert.equal(fighterRefereeGesture({...scene,move}),gesture);
  assert.ok(left.limbs.backArm.end.x<-90);assert.ok(right.limbs.frontArm.end.x>90);assert.ok(Math.abs(left.limbs.backArm.end.x+right.limbs.frontArm.end.x)<1e-8);assert.ok(Math.abs(left.limbs.backArm.end.y-right.limbs.frontArm.end.y)<1e-8);
  const y=left.limbs.backArm.end.y-left.shoulder.y;assert.ok(gesture==='low'?y>40:gesture==='level'?Math.abs(y)<1e-8:y<-60);
  assert.deepEqual(right.limbs.backArm,idle.limbs.backArm);
 }
 const chamber=fighterRefereePose({...scene,mode:'judging',exam:true,progress:.2,playerAttacks:true});assert.ok(chamber.limbs.backArm.end.x>0);assert.ok(chamber.limbs.backArm.end.y<idle.limbs.backArm.end.y-40);
});


test('referee is centred in every arena and only awards the point after the fighters have returned',async()=>{
 const {fighterRefereeAnchor,FIGHTER_REFEREE_PLACEMENT,fighterRefereePoint}=await import('../src/lib/calcu-fighter-motion.ts');assert.equal(FIGHTER_REFEREE_PLACEMENT.x,0);
 for(const [w,h] of [[1440,400],[390,400],[844,120],[320,160]]){const anchor=fighterRefereeAnchor(w,h);assert.equal(anchor.x,w/2);assert.ok(anchor.headTop>15&&anchor.headTop<h*.6);}
 assert.equal(fighterRefereePoint({...scene,exam:true,progress:.6}),0);assert.equal(fighterRefereePoint({...scene,mode:'judging',exam:true,progress:.6}),1);assert.equal(fighterRefereePoint({...scene,mode:'judging',exam:true,progress:1}),0);
});


test('the player kneels on the mat while receiving a headband, then stands up before training resumes',async()=>{
 const {fighterCeremonyPoses}=await import('../src/lib/calcu-fighter-motion.ts');
 const poses=(p:number)=>fighterCeremonyPoses({...scene,mode:'ceremony',progress:p}),idle=poses(0).player;
 for(let n=0;n<=100;n++){
  const {player,kneel}=poses(n/100);assert.ok(kneel>=0&&kneel<=1);
  for(const name of ['frontLeg','backLeg'] as const){const leg=player.limbs[name];assert.ok(leg.end.y<=-7+1e-8);assert.ok(leg.joint.y<=-11);}
  assert.ok(Math.abs(player.limbs.frontLeg.end.y+7)<1e-8);
 }
 for(const p of [CEREMONY.kneeling,CEREMONY.presented,CEREMONY.attach,CEREMONY.release].map(t=>t/FIGHTER_CEREMONY_MS)){
  const {player,kneel}=poses(p);assert.equal(kneel,1);assert.ok(player.head.y>idle.head.y+50);assert.ok(player.hip.y>idle.hip.y+50);assert.ok(player.limbs.backLeg.joint.y>-20);assert.ok(Math.abs(player.limbs.backLeg.end.y-player.limbs.backLeg.joint.y)<5);
 }
 const kneeling=poses(CEREMONY.attach/FIGHTER_CEREMONY_MS),standing=poses(1);assert.equal(kneeling.attached,true);assert.equal(standing.kneel,0);assert.deepEqual(standing.player,idle);
 assert.ok(kneeling.master.limbs.frontArm.end.y>idle.head.y+15);assert.ok(Math.abs(kneeling.master.limbs.frontArm.end.y-(kneeling.player.head.y-24))<5);
});


test('ceremony actors leave and enter in order, with two standing bows and an award only while kneeling',async()=>{
 const {fighterCeremonyPoses}=await import('../src/lib/calcu-fighter-motion.ts');
 const at=(t:number)=>fighterCeremonyPoses({...scene,mode:'ceremony',progress:t/FIGHTER_CEREMONY_MS});
 const initial=at(0);assert.equal(initial.playerX,-245);assert.equal(initial.opponentX,245);assert.equal(initial.opponentVisible,true);assert.equal(initial.masterVisible,false);assert.equal(initial.kneel,0);assert.equal(initial.bow,0);
 let previous=initial.opponentX;
 for(let t=0;t<=CEREMONY.opponentOut;t+=50){const s=at(t);assert.ok(s.opponentX>=previous);assert.equal(s.masterVisible,false);assert.equal(s.kneel,0);assert.equal(s.playerX,initial.playerX);previous=s.opponentX;}
 assert.equal(at(CEREMONY.opponentOut).opponentVisible,false);
 let masterX=at(CEREMONY.masterEnter).masterX;
 for(let t=CEREMONY.masterEnter;t<=CEREMONY.masterArrived;t+=50){const s=at(t);assert.equal(s.opponentVisible,false);assert.ok(s.masterX<=masterX);assert.equal(s.masterFacing,-1);assert.equal(s.kneel,0);assert.equal(s.bow,0);masterX=s.masterX;}
 for(const t of [CEREMONY.bowDown,CEREMONY.thankDown]){const s=at(t);assert.equal(s.bow,1);assert.equal(s.kneel,0);assert.equal(s.masterVisible,true);assert.equal(s.masterX,15);assert.ok(s.player.head.y>initial.player.head.y+30);assert.ok(Math.hypot(s.masterX-s.master.head.x-s.playerX-s.player.head.x,s.master.head.y-s.player.head.y)>150);}
 assert.equal(at(CEREMONY.kneeling).kneel,1);assert.equal(at(CEREMONY.attach-1).attached,false);
 const award=at(CEREMONY.attach);assert.equal(award.attached,true);assert.equal(award.kneel,1);assert.equal(award.reach,1);
 // The hands actually meet the kneeling player's headband in world space.
 const hand=award.master.limbs.frontArm.end;assert.ok(Math.abs(award.masterX-hand.x-(award.playerX+award.player.head.x+42))<1e-6);assert.ok(Math.abs(hand.y-(award.player.head.y-24))<1e-6);
 assert.equal(at(CEREMONY.standing).kneel,0);assert.equal(at(CEREMONY.turned).masterFacing,1);
 for(let t=CEREMONY.turned;t<=CEREMONY.masterOut;t+=50){const s=at(t);assert.ok(s.masterX>=masterX);assert.equal(s.kneel,0);assert.equal(s.bow,0);assert.equal(s.attached,true);masterX=s.masterX;}
 const end=at(FIGHTER_CEREMONY_MS);assert.equal(end.masterVisible,false);assert.equal(end.opponentVisible,false);assert.equal(end.stage,'complete');assert.deepEqual(end.player,initial.player);
});

test('ceremony exits clear wide arenas and every pose remains continuous at phase boundaries',async()=>{
 const {fighterCeremonyPoses}=await import('../src/lib/calcu-fighter-motion.ts');
 const at=(t:number,width=760)=>fighterCeremonyPoses({...scene,mode:'ceremony',progress:t/FIGHTER_CEREMONY_MS},width);
 for(const width of [410,725,1800,2800]){assert.ok(at(CEREMONY.opponentOut,width).opponentX>width+100);assert.ok(at(CEREMONY.masterEnter,width).masterX>width+100);assert.ok(at(CEREMONY.masterOut,width).masterX>width+100);}
 for(const t of Object.values(CEREMONY)){
  const before=at(Math.max(0,t-.01)),after=at(Math.min(FIGHTER_CEREMONY_MS,t+.01));
  for(const name of ['player','opponent','master'] as const){
   for(const part of ['hip','shoulder','head'] as const)assert.ok(Math.hypot(before[name][part].x-after[name][part].x,before[name][part].y-after[name][part].y)<.1);
   for(const limb of ['frontArm','backArm','frontLeg','backLeg'] as const)assert.ok(Math.hypot(before[name].limbs[limb].end.x-after[name].limbs[limb].end.x,before[name].limbs[limb].end.y-after[name].limbs[limb].end.y)<.1);
  }
  assert.ok(Math.abs(before.masterX-after.masterX)<.1);assert.ok(Math.abs(before.opponentX-after.opponentX)<.1);
 }
});
