import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyLevelRows,robbyTransportTarget,robbyGateOpen,robbyCircuitPowered,ROBBY_BOMB_FUSE,ROBBY_LEVEL_COUNT,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
const corridor=['##########','#Rp...p.E#','##########'];

test('pads require exactly two partners per letter and return the matching destination',()=>{
 const s=newRobby(corridor);assert.equal(robbyTile(s,2,1),'transport');assert.deepEqual(robbyTransportTarget(s,2,1),{x:6,y:1});
 assert.equal(robbyTransportTarget(s,1,1),undefined);
 for(const row of ['#Rp.....E#','#Rppp...E#','#Rpq...pE#'])assert.throws(()=>newRobby(['##########',row,'##########']),/exactly two/);
 const t=newRobby(['############','#Rp.qp.q.tE#','#........t.#','############']);assert.equal(t.portals!.length,3);
});
test('entry transports once, waiting never bounces, leaving and re-entering enables the return trip',()=>{
 const s=newRobby(corridor);stepRobby(s,'right');assert.deepEqual(s.player,{x:6,y:1});assert.equal(s.moves,1);
 assert.equal(s.events.filter(e=>e.kind==='warp').length,1);assert.deepEqual(s.portalLock,{x:6,y:1});
 for(let i=0;i<30;i++){stepRobby(s);assert.equal(s.player.x,6);assert.equal(s.events.some(e=>e.kind==='warp'),false);}
 stepRobby(s,'left');assert.equal(s.player.x,5);stepRobby(s,'right');assert.equal(s.player.x,2);assert.equal(s.moves,3);
});
test('adjacent pads still perform at most one transfer per tick, never recursive bouncing',()=>{
 const s=newRobby(['########','#Rpp..E#','########']);stepRobby(s,'right');assert.equal(s.player.x,3);assert.equal(s.warps!.length,1);
 stepRobby(s);assert.equal(s.player.x,3);stepRobby(s,'left');assert.equal(s.player.x,3);assert.equal(s.warps!.filter(w=>w.tick===s.tick).length,1);
});
test('occupied output waits without remote pushing, then retries automatically after it clears',()=>{
 const s=newRobby(corridor);s.objects.push({id:0,kind:'crate',x:6,y:1,moving:false});stepRobby(s,'right');
 assert.equal(s.player.x,2);for(let i=0;i<4;i++)stepRobby(s);assert.equal(s.player.x,2);assert.equal(s.objects[0].x,6);assert.equal(s.warps!.length,0);
 s.objects[0].x=7;stepRobby(s);assert.equal(s.player.x,6);assert.equal(s.objects[0].x,7);
});
test('two occupied ends never swap, overlap, or fall through a waiting entry',()=>{
 const s=newRobby(['##########','#.p...p.E#','#Rmmmmmmm#','##########']);
 s.objects.push({id:0,kind:'rock',x:2,y:1,moving:false},{id:1,kind:'crate',x:6,y:1,moving:false});
 for(let i=0;i<20;i++)stepRobby(s);assert.deepEqual(s.objects.map(o=>[o.x,o.y]),[[2,1],[6,1]]);assert.equal(s.warps!.length,0);
 s.objects.pop();stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,1]);assert.equal(s.warps!.length,1);
 for(let i=0;i<5;i++)stepRobby(s);assert.equal(s.objects[0].x,6);
});
test('conveyors transport cargo onto pads, with gravity only resuming on the following tick',()=>{
 const s=newRobby(['##########','#R>p..p.E#','#mmmmmmmm#','##########']);s.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 stepRobby(s);stepRobby(s);stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,1]);
 assert.equal(s.events.filter(e=>e.kind==='warp').length,1);s.tiles[2*s.width+6]='empty';stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,2]);
});
test('a pushed crate enters a pad and is not dropped or transported twice in the same tick',()=>{
 const s=newRobby(['##########','#RCp..p.E#','#mmmmmmmm#','##########']);stepRobby(s,'right');
 assert.deepEqual(s.player,{x:2,y:1});assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,1]);assert.equal(s.objects[0].moving,false);
});
test('arrival above Robby gives the normal warning tick, allowing escape rather than instant crushing',()=>{
 for(const escape of [true,false]){
  const s=newRobby(['##########','#.p...p.E#','#.....R..#','##########']);s.objects.push({id:0,kind:'rock',x:2,y:1,moving:true});
  stepRobby(s);assert.equal(s.objects[0].x,6);assert.equal(s.objects[0].moving,false);assert.equal(s.phase,'playing');
  stepRobby(s);assert.equal(s.objects[0].moving,true);assert.equal(s.phase,'playing');stepRobby(s,escape?'left':undefined);
  assert.equal(s.phase,escape?'playing':'lost');
 }
});
test('bombs retain active fuses, arm normally when falling onto a pad, and never gain extra fuse time',()=>{
 const s=newRobby(['##########','#.p...p.E#','#Rmmmmmmm#','##########']);s.objects.push({id:0,kind:'bomb',x:2,y:1,moving:false,fuse:8});
 stepRobby(s);assert.equal(s.objects[0].x,6);assert.equal(s.objects[0].fuse,7);stepRobby(s);assert.equal(s.objects[0].fuse,6);
 const t=newRobby(['##########','#..D....E#','#..p..p..#','#Rmmmmmmm#','##########']);t.objects[0].moving=true;stepRobby(t);
 assert.deepEqual([t.objects[0].x,t.objects[0].y],[6,2]);assert.equal(t.objects[0].fuse,ROBBY_BOMB_FUSE);stepRobby(t);assert.equal(t.objects[0].fuse,ROBBY_BOMB_FUSE-1);
});
test('waiting bombs keep counting and exploding; transport pads survive, cargo does not',()=>{
 const s=newRobby(['##########','#.p...p.E#','#mmmmmmmm#','#Rmmmmmmm#','##########']);
 s.objects.push({id:0,kind:'bomb',x:2,y:1,moving:false,fuse:3},{id:1,kind:'crate',x:6,y:1,moving:false});
 for(let i=0;i<3;i++)stepRobby(s);assert.equal(s.objects.some(o=>o.kind==='bomb'),false);assert.equal(robbyTile(s,2,1),'transport');assert.equal(robbyTile(s,6,1),'transport');assert.equal(s.phase,'playing');
});
test('floating capsules travel too, then resume rising on the next tick',()=>{
 const s=newRobby(['##########','#.......E#','#.p...p..#','#Rmmmmmmm#','##########']);s.objects.push({id:0,kind:'balloon',x:2,y:2,moving:false});
 stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,2]);stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,1]);
});
test('snapshot portal pairs, locks and warp endpoints are deeply independent',()=>{
 const s=newRobby(corridor);stepRobby(s,'right');s.objects.push({id:0,kind:'crate',x:2,y:1,moving:false,portalLock:{x:2,y:1}});
 const c=robbySnapshot(s);c.portals![0].ends[0].x=0;c.portalLock!.x=0;c.warps![0].to.x=0;c.warps![0].from.x=0;c.objects[0].portalLock!.x=0;
 assert.equal(s.portals![0].ends[0].x,2);assert.equal(s.portalLock!.x,6);assert.equal(s.warps![0].to.x,6);assert.equal(s.warps![0].from.x,2);assert.equal(s.objects[0].portalLock!.x,2);
});
test('route analysis follows paired pads across walls, but never invents connections between different pairs',()=>{
 const s=newRobby(['###########','#Rp#p.h.E##','###########']);assert.equal(robbyHasPossibleRoute(s),true);
 const t=newRobby(['############','#Rpp#qqh.E##','############']);assert.equal(robbyHasPossibleRoute(t),false);
});

function solve(level:number){
 const s=newRobby(robbyPrototypeRows(level)),protectedCells=new Set(level===12?['9,6']:[]);
 const tick=(d?:Direction)=>{stepRobby(s,d);assert.notEqual(s.phase,'lost',`lost ${s.player.x},${s.player.y}`);assert.equal(robbyHasPossibleRoute(s),true,`false dead end ${s.player.x},${s.player.y}`);};
 const act=(d:Direction)=>{const before=s.moves;tick(d);assert.ok(s.moves>before);};
 const go=(x:number,y:number)=>{
  for(let n=0;n<150;n++){
   if(s.player.x===x&&s.player.y===y)return;
   const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i];if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]] as const){
     const nx=p.x+dx,ny=p.y+dy,key=nx+','+ny,tile=robbyTile(s,nx,ny);
     if(seen.has(key)||protectedCells.has(key)||tile==='transport'||tile==='wall'||tile==='brick'||tile==='gate'&&!robbyGateOpen(s,nx,ny)||tile==='exit'&&s.hearts!==s.total||s.objects.some(o=>o.x===nx&&o.y===ny)||s.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     seen.add(key);queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);act(path![0]);
  }
  assert.fail('route did not converge');
 };
 // Collect the left chamber before using the deliberately bidirectional links.
 for(const p of s.tiles.flatMap((t,i)=>t==='heart'&&i%s.width<(level===11?8:7)?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]))go(p.x,p.y);
 if(level===11){go(3,5);act('right');assert.deepEqual(s.player,{x:11,y:5});}
 else{
  go(4,7);act('down');assert.deepEqual(s.player,{x:10,y:8});
  go(9,4);go(10,7);act('down');assert.deepEqual(s.player,{x:4,y:8});
  go(3,3);act('left');act('right');for(let i=0;i<30;i++)tick();
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[9,5]);assert.equal(robbyCircuitPowered(s,1),true);
  go(4,7);act('down');assert.deepEqual(s.player,{x:10,y:8});
 }
 for(const p of s.tiles.flatMap((t,i)=>t==='heart'?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]))go(p.x,p.y);
 const exit=s.tiles.indexOf('exit');go(exit%s.width,Math.floor(exit/s.width));assert.equal(s.hearts,8);assert.equal(s.phase,'won');
}
for(const level of [11,12])test(`transport workshop ${level+1} has a complete solution with route checking after every tick`,()=>solve(level));
test('one hundred workshops and transport instructions have complete translations',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);for(let level=0;level<ROBBY_LEVEL_COUNT;level++){const s=newRobby(robbyLevelRows(level));assert.equal(s.total,8);assert.equal(robbyHasPossibleRoute(s),true);}
 for(const field of ['level12','level13','level12Body','level13Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[field])).size,4);
});

test('rolling bombs arm when landing on either a free or blocked entry, without losing their fuse',()=>{
 for(const blocked of [true,false]){
  const s=newRobby(['##########','#.pD..p.E#','#m.mmmmmm#','#Rmmmmmmm#','##########']);
  if(blocked)s.objects.push({id:1,kind:'crate',x:6,y:1,moving:false});
  stepRobby(s);const bomb=s.objects.find(o=>o.kind==='bomb')!;
  assert.equal(bomb.x,blocked?2:6);assert.equal(bomb.fuse,ROBBY_BOMB_FUSE);stepRobby(s);assert.equal(bomb.fuse,ROBBY_BOMB_FUSE-1);
 }
});
