import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyObjectCell,robbyLevelRows,robbyBarrierCycle,robbyBarrierState,robbyBarrierOpen,robbyGateOpen,robbyCircuitPowered,ROBBY_BARRIER_CLOSED_TICKS as CLOSED,ROBBY_BARRIER_OPEN_TICKS as OPEN,ROBBY_BARRIER_WARN_TICKS as WARN,ROBBY_LEVEL_COUNT,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyTapWalk,robbyContinueWalk} from '../src/lib/robby-tap.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
const PERIOD=CLOSED+OPEN;
const corridor=['#########','#R.Z..hE#','#########'];

test('cycle is closed 18 ticks, open 30, and warns during the last eight without any wall clock',()=>{
 for(let tick=0;tick<PERIOD*3;tick++){
  const phase=tick%PERIOD,s=robbyBarrierCycle(tick);assert.equal(s.open,phase>=CLOSED);assert.equal(s.warning,phase>=PERIOD-WARN);
  assert.equal(s.remaining,phase<CLOSED?CLOSED-phase:PERIOD-phase);assert.ok(s.progress>0&&s.progress<=1);
 }
 assert.equal(robbyBarrierCycle(CLOSED).remaining,OPEN);assert.equal(robbyBarrierCycle(PERIOD).remaining,CLOSED);
});
test('barriers parse with staggered clocks and snapshots are independent',()=>{
 const s=newRobby(['##########','#R.Z.Y.hE#','##########']);assert.equal(robbyTile(s,3,1),'barrier');assert.equal(s.barriers!.length,2);
 assert.equal(robbyBarrierState(s,3,1)!.phase,'closed');assert.equal(robbyBarrierState(s,5,1)!.phase,'open');assert.equal(robbyBarrierState(s,1,1),undefined);
 const copy=robbySnapshot(s);copy.barriers![0].offset=99;assert.equal(s.barriers![0].offset,0);
});
test('closed fields stop walking safely, then the exact opening tick permits passage',()=>{
 const s=newRobby(corridor);stepRobby(s,'right');stepRobby(s,'right');assert.equal(s.player.x,2);assert.equal(s.phase,'playing');
 assert.equal(robbyObjectCell(s,3,1),false);while(s.tick<CLOSED-1)stepRobby(s);stepRobby(s,'right');assert.equal(s.player.x,3);assert.equal(s.phase,'playing');
 stepRobby(s,'right');assert.equal(s.player.x,4);
});
test('closing never crushes Robby; the cycle continues and closes once the occupied cell is vacated',()=>{
 const s=newRobby(corridor);s.player={x:3,y:1};s.tick=PERIOD-1;stepRobby(s);
 assert.equal(s.phase,'playing');assert.equal(robbyBarrierState(s,3,1)!.phase,'held');assert.equal(robbyBarrierOpen(s,3,1),true);
 for(let i=0;i<5;i++)stepRobby(s);assert.equal(s.phase,'playing');assert.equal(s.tick,PERIOD+5);
 stepRobby(s,'right');assert.equal(robbyBarrierOpen(s,3,1),false);assert.equal(s.events.filter(e=>e.kind==='barrier-close').length,1);
});
test('a closing laser destroys a crate before it can be pushed out',()=>{
 const s=newRobby(['#########','#RCZ..hE#','#########']);s.tick=CLOSED-1;
 stepRobby(s,'right');assert.equal(s.objects[0].x,3);assert.equal(s.phase,'playing');
 s.tick=PERIOD-2;stepRobby(s);assert.equal(s.objects.length,1);assert.equal(robbyBarrierState(s,3,1)!.phase,'warning');
 stepRobby(s,'right');assert.equal(s.objects.length,0);assert.equal(s.phase,'playing');
 assert.ok(s.events.some(e=>e.kind==='crate-burn'&&e.x===3&&e.y===1));
 assert.ok(s.events.some(e=>e.kind==='barrier-close'));
 assert.equal(s.blasts!.at(-1)!.kind,'laser');
 stepRobby(s);assert.equal(s.events.some(e=>e.kind==='crate-burn'),false);
});
test('a crate moved out during the warning survives the next red phase',()=>{
 const s=newRobby(['#########','#RCZ..hE#','#########']);s.tick=CLOSED-1;stepRobby(s,'right');
 s.tick=PERIOD-2;stepRobby(s,'right');assert.equal(s.objects[0].x,4);
 stepRobby(s,'left');assert.equal(s.objects.length,1);assert.equal(robbyBarrierState(s,3,1)!.phase,'closed');
 assert.equal(s.events.some(e=>e.kind==='crate-burn'),false);
});
test('destroying the only usable weight makes a distant required gate unsolvable',()=>{
 const s=newRobby(['#############','#RCZ.1..I.hE#','#############']);s.tick=CLOSED-1;stepRobby(s,'right');
 assert.equal(robbyHasPossibleRoute(s),true);
 s.tick=PERIOD-1;stepRobby(s);
 assert.equal(s.objects.length,0);assert.equal(robbyHasPossibleRoute(s),false);
 assert.equal(robbyGateOpen(s,8,1),false);
});
test('losing an unnecessary crate does not falsely end an otherwise solvable level',()=>{
 const s=newRobby(['#############','#RCZ.1..I.hE#','#############']);
 s.objects.push({id:1,kind:'crate',x:5,y:1,moving:false});s.tick=CLOSED-1;stepRobby(s,'right');
 s.tick=PERIOD-1;stepRobby(s);assert.equal(s.objects.length,1);
 assert.equal(robbyHasPossibleRoute(s),true);assert.equal(robbyGateOpen(s,8,1),true);
});
test('offset lasers destroy crates on their own closing tick, without damaging neighbors',()=>{
 const s=newRobby(['#########','#R.YX.hE#','#########']);
 s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false},{id:1,kind:'bomb',x:2,y:1,moving:false});
 s.tick=PERIOD-24-2;stepRobby(s);assert.equal(s.objects.length,2);
 stepRobby(s);assert.deepEqual(s.objects.map(o=>o.kind),['bomb']);
 assert.equal(s.objects[0].fuse,undefined);assert.equal(robbyTile(s,4,1),'brick');assert.equal(s.phase,'playing');
});
test('non-crate cargo retains its existing laser occupancy protection',()=>{
 for(const kind of ['rock','bomb','balloon'] as const){
  const s=newRobby(['#########','#R.Z..hE#','#########']);s.objects.push({id:0,kind,x:3,y:1,moving:false});
  s.tick=PERIOD-1;stepRobby(s);assert.equal(s.objects.length,1);assert.equal(robbyBarrierState(s,3,1)!.phase,'held');
 }
});
test('closed barriers block pushed cargo and conveyor delivery, not only the robot',()=>{
 const s=newRobby(['#########','#RCZ..hE#','#########']);stepRobby(s,'right');assert.equal(s.player.x,1);assert.equal(s.objects[0].x,2);
 const t=newRobby(['#########','#R>Z..hE#','#########']);t.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 for(let i=0;i<6;i++)stepRobby(t);assert.equal(t.objects[0].x,2);while(t.tick<CLOSED)stepRobby(t);assert.equal(t.objects[0].x,3);
});
test('a crate waits above a closed barrier, falls through on opening, and powers its plate',()=>{
 const s=newRobby(['#########','#..C....#','#..Z....#','#.......#','#R.1I.hE#','#########']);
 for(let i=0;i<CLOSED-1;i++)stepRobby(s);assert.equal(s.objects[0].y,1);stepRobby(s);assert.equal(s.objects[0].y,2);
 stepRobby(s);stepRobby(s);assert.equal(s.objects[0].y,4);assert.equal(robbyCircuitPowered(s,1),true);assert.equal(s.phase,'playing');
});
test('falling rocks and rising capsules obey the same closed/open collision rule',()=>{
 const rock=newRobby(['#########','###O#####','###Z#####','#RmmmmhE#','#########']);
 for(let i=0;i<5;i++)stepRobby(rock);assert.equal(rock.objects[0].y,1);rock.tick=CLOSED-1;stepRobby(rock);assert.equal(rock.objects[0].y,2);
 const cap=newRobby(['#########','#......E#','###Z#####','###B#####','#Rmmmmhm#','#########']);
 for(let i=0;i<5;i++)stepRobby(cap);assert.equal(cap.objects[0].y,3);cap.tick=CLOSED-1;stepRobby(cap);assert.equal(cap.objects[0].y,2);stepRobby(cap);assert.equal(cap.objects[0].y,1);
});
test('barriers survive blasts; waiting bombs keep their ordinary fuse instead of freezing',()=>{
 const s=newRobby(['#########','###D#####','###Z#####','#RmmmmhE#','#########']);s.objects[0].moving=true;stepRobby(s);assert.ok(s.objects[0].fuse);
 for(let i=0;i<15;i++)stepRobby(s);assert.equal(s.objects.length,0);assert.equal(robbyTile(s,3,2),'barrier');assert.equal(s.phase,'playing');
});
test('opening, warning and closing sounds have one event per transition, never a repeated alarm',()=>{
 const s=newRobby(corridor),events:string[]=[];for(let i=0;i<PERIOD*2;i++){stepRobby(s);events.push(...s.events.filter(e=>e.kind.startsWith('barrier-')).map(e=>e.kind));}
 assert.deepEqual(events,['barrier-open','barrier-warn','barrier-close','barrier-open','barrier-warn','barrier-close']);
});
test('no simulation steps means no phase changes; restarting begins at the same clock phase',()=>{
 const s=newRobby(corridor);for(let i=0;i<5;i++)stepRobby(s);const before=robbySnapshot(s);
 for(let i=0;i<100;i++)robbyBarrierState(s,3,1);assert.deepEqual(robbySnapshot(s),before);
 const reset=newRobby(corridor);assert.equal(reset.tick,0);assert.equal(robbyBarrierState(reset,3,1)!.remaining,CLOSED);
});
test('tap walking waits at a closed timed field, then proceeds, while other obstacles still stop',()=>{
 const s=newRobby(corridor);let walk=robbyTapWalk(s.player,{x:5,y:1});
 for(let i=0;i<CLOSED+5;i++){
  const before={...s.player};stepRobby(s,walk?.direction);walk=robbyContinueWalk(walk,before,s.player,s);
  if(s.tick<CLOSED){assert.ok(walk);assert.equal(s.player.x,2);}
 }
 assert.equal(s.player.x,5);assert.equal(walk,undefined);assert.equal(s.moves,4);
 const wall=newRobby(['#########','#R.#..hE#','#########']);let blocked=robbyTapWalk(wall.player,{x:5,y:1});
 for(let i=0;i<3;i++){const before={...wall.player};stepRobby(wall,blocked?.direction);blocked=robbyContinueWalk(blocked,before,wall.player,wall);}
 assert.equal(blocked,undefined);assert.equal(wall.player.x,2);
});
test('route analysis never mistakes a temporary closed field for a permanent dead end',()=>{
 const s=newRobby(corridor);for(let i=0;i<PERIOD*2;i++){stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);}
 const wall=newRobby(['#########','#R.#..hE#','#########']);assert.equal(robbyHasPossibleRoute(wall),false);
});

function solve(level:number){
 const s=newRobby(robbyPrototypeRows(level)),protectedCells=new Set(level===14?['6,8']:[]);
 const tick=(d?:Direction)=>{stepRobby(s,d);assert.notEqual(s.phase,'lost',`lost ${s.player.x},${s.player.y}`);assert.equal(robbyHasPossibleRoute(s),true,`false dead end ${s.player.x},${s.player.y}`);};
 const act=(d:Direction)=>{
  const before=s.moves;for(let wait=0;wait<=PERIOD;wait++){
   tick(d);if(s.moves>before)return;
   const dx=d==='left'?-1:d==='right'?1:0,dy=d==='up'?-1:d==='down'?1:0;
   assert.equal(robbyTile(s,s.player.x+dx,s.player.y+dy),'barrier',`unexpected blockage ${d} at ${s.player.x},${s.player.y}`);
  }assert.fail('barrier failed to open');
 };
 const go=(x:number,y:number)=>{
  for(let n=0;n<150;n++){
   if(s.player.x===x&&s.player.y===y)return;
   const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i];if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]] as const){
     const nx=p.x+dx,ny=p.y+dy,key=nx+','+ny,tile=robbyTile(s,nx,ny);
     if(seen.has(key)||protectedCells.has(key)||tile==='wall'||tile==='brick'||tile==='gate'&&!robbyGateOpen(s,nx,ny)||tile==='exit'&&s.hearts!==s.total||s.objects.some(o=>o.x===nx&&o.y===ny)||s.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     seen.add(key);queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);act(path![0]);
  }assert.fail('route did not converge');
 };
 if(level===14){
  go(6,4);go(6,6);go(4,3);act('left');act('right');for(let i=0;i<PERIOD*2;i++)tick();
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,7]);assert.equal(robbyCircuitPowered(s,1),true);
 }
 for(const p of s.tiles.flatMap((t,i)=>t==='heart'?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]))go(p.x,p.y);
 const exit=s.tiles.indexOf('exit');go(exit%s.width,Math.floor(exit/s.width));assert.equal(s.hearts,8);assert.equal(s.phase,'won');
}
for(const level of [13,14])test(`rhythmic workshop ${level+1} has a complete solution with route checking every tick`,()=>solve(level));
test('all one hundred levels and barrier instructions have four complete translations',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);for(let i=0;i<ROBBY_LEVEL_COUNT;i++){const s=newRobby(robbyLevelRows(i));assert.equal(s.total,8);assert.equal(robbyHasPossibleRoute(s),true);}
 for(const field of ['level14','level15','level14Body','level15Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[field])).size,4);
 for(const c of Object.values(robbyCopy))assert.ok(c.rules.includes('1.44')||c.rules.includes('1,44'));
});

test('missing the receiver plate in workshop fifteen still detects an irrecoverable cargo drop',()=>{
 const s=newRobby(robbyPrototypeRows(14));s.objects[0].x=6;s.objects[0].y=7;s.player={x:2,y:8};s.tiles[8*s.width+6]='empty';
 for(let i=0;i<3;i++)stepRobby(s);assert.equal(s.objects[0].y,8);assert.equal(s.phase,'playing');assert.equal(robbyHasPossibleRoute(s),false);
});
