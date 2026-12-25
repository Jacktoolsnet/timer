import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyLevelRows,robbyCircuitPowered,robbyGateOpen,robbyBeltDirection,ROBBY_LEVEL_COUNT,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';

test('a toggle latches on entry, never while waiting, and switches off on re-entry',()=>{
 const s=newRobby(['########','#Ra.I.E#','########']);
 assert.equal(robbyTile(s,2,1),'switch');assert.equal(robbyGateOpen(s,4,1),false);
 stepRobby(s,'right');assert.equal(robbyCircuitPowered(s,1),true);assert.ok(s.events.some(e=>e.kind==='switch'));
 for(let i=0;i<30;i++){stepRobby(s);assert.equal(s.events.some(e=>e.kind==='switch'),false);}
 stepRobby(s,'left');assert.equal(robbyGateOpen(s,4,1),true);
 stepRobby(s,'right');assert.equal(robbyGateOpen(s,4,1),false);
 const reset=newRobby(['########','#Ra.I.E#','########']);assert.equal(robbyCircuitPowered(reset,1),false);
});
test('multiple switches share one circuit state, snapshot arrays and latches are independent',()=>{
 const s=newRobby(['#########','#Ra.aI.E#','#########']);stepRobby(s,'right');
 const copy=robbySnapshot(s);copy.circuits![0].latched=false;copy.circuits![0].switches![0].x=0;
 assert.equal(s.circuits![0].latched,true);assert.equal(s.circuits![0].switches![0].x,2);
 stepRobby(s,'right');stepRobby(s,'right');assert.equal(s.circuits![0].latched,false);
});
test('marked conveyors reverse on the same tick; unrelated belts and other circuits stay unchanged',()=>{
 const s=newRobby(['############','#Ra.(>.[bJE#','############']);
 assert.equal(robbyBeltDirection(s,4,1),-1);assert.equal(robbyBeltDirection(s,5,1),1);assert.equal(robbyBeltDirection(s,7,1),-1);
 stepRobby(s,'right');assert.equal(robbyBeltDirection(s,4,1),1);assert.equal(robbyBeltDirection(s,5,1),1);assert.equal(robbyBeltDirection(s,7,1),-1);
 const copy=robbySnapshot(s);copy.circuits![0].belts![0].x=0;assert.equal(s.circuits![0].belts![0].x,4);
});
test('a switched belt can carry cargo in its new direction without a gate event or duplicate step',()=>{
 const s=newRobby(['#########','#Ra.(..E#','#########']);s.objects.push({id:0,kind:'crate',x:4,y:1,moving:false});
 stepRobby(s,'right');stepRobby(s);stepRobby(s);assert.equal(s.objects[0].x,5);
 assert.equal(s.events.filter(e=>e.kind==='convey').length,1);assert.equal(s.events.some(e=>e.kind==='gate'),false);
});
test('arrival on a belt activates a switch once; cargo does not activate it',()=>{
 const s=newRobby(['########','#R>aI.E#','########']);stepRobby(s,'right');stepRobby(s);stepRobby(s);
 assert.equal(s.player.x,3);assert.equal(s.circuits![0].latched,true);assert.equal(s.events.filter(e=>e.kind==='switch').length,1);
 for(let i=0;i<9;i++)stepRobby(s);assert.equal(s.circuits![0].latched,true);
 const cargo=newRobby(['########','#R>aI.E#','########']);cargo.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 for(let i=0;i<3;i++)stepRobby(cargo);assert.equal(cargo.objects[0].x,3);assert.equal(!!cargo.circuits![0].latched,false);
});
test('a latched switch and weighted plates independently power gates; occupied gates never close',()=>{
 const s=newRobby(['#########','#Ra.1I.E#','#########']);stepRobby(s,'right');stepRobby(s,'right');stepRobby(s,'right');
 s.circuits![0].latched=false;assert.equal(robbyGateOpen(s,5,1),true);stepRobby(s,'right');assert.equal(robbyGateOpen(s,5,1),true);
 stepRobby(s,'right');assert.equal(robbyGateOpen(s,5,1),false);
 s.objects.push({id:0,kind:'crate',x:5,y:1,moving:false});assert.equal(robbyGateOpen(s,5,1),true);
});
test('explosions preserve switches and their setting',()=>{
 const s=newRobby(['#########','#Ra...IE#','#..D....#','#########']);stepRobby(s,'right');stepRobby(s,'left');s.objects[0].fuse=1;stepRobby(s);
 assert.equal(s.phase,'playing');assert.equal(robbyTile(s,2,1),'switch');assert.equal(s.circuits![0].latched,true);
});
test('unreachable switches do not magically open gates, reachable switches can reopen a closed route',()=>{
 const blocked=newRobby(['########','#RIa.hE#','########']);assert.equal(robbyHasPossibleRoute(blocked),false);
 const possible=newRobby(['########','#RaI.hE#','########']);assert.equal(robbyHasPossibleRoute(possible),true);
 stepRobby(possible,'right');stepRobby(possible,'left');stepRobby(possible,'right');assert.equal(possible.circuits![0].latched,false);assert.equal(robbyHasPossibleRoute(possible),true);
});
test('an empty switch circuit without a plate is not automatically powered by route analysis',()=>{
 const s=newRobby(['#########','#RI..hE##','#a#######','#########']);
 // The switch is initially reachable; sealing its only approach proves the route blocked.
 s.tiles[2*s.width+1]='wall';assert.equal(robbyHasPossibleRoute(s),false);
});

function solve(level:number){
 const s=newRobby(level<20?robbyPrototypeRows(level):robbyLevelRows(level)),protectedCells=new Set(level===10?['3,6','9,6']:[]);
 const tick=(d?:Direction)=>{stepRobby(s,d);assert.notEqual(s.phase,'lost',`lost at ${s.player.x},${s.player.y}`);assert.equal(robbyHasPossibleRoute(s),true,`false dead end at ${s.player.x},${s.player.y}`);};
 const act=(d:Direction)=>{const before=s.moves;tick(d);assert.ok(s.moves>before,`blocked ${d} at ${s.player.x},${s.player.y}`);};
 const go=(x:number,y:number)=>{
  for(let attempt=0;attempt<120;attempt++){
   if(s.player.x===x&&s.player.y===y)return;
   const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i];if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]] as const){
     const nx=p.x+dx,ny=p.y+dy,key=nx+','+ny,tile=robbyTile(s,nx,ny);
     if(seen.has(key)||protectedCells.has(key)||tile==='switch'&&(nx!==x||ny!==y)||tile==='wall'||tile==='brick'||tile==='gate'&&!robbyGateOpen(s,nx,ny)||tile==='exit'&&s.hearts!==s.total||s.objects.some(o=>o.x===nx&&o.y===ny)||s.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     seen.add(key);queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);act(path![0]);
  }
  assert.fail('route did not converge');
 };
 if(level===9){go(4,5);go(5,5);assert.equal(robbyGateOpen(s,8,5),true);}
 else{
  go(3,4);go(9,4); // Prepare both drop cells, preserving the supports under plates.
  go(4,3);act('right');act('left');for(let i=0;i<30;i++)tick();
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,5]);assert.equal(robbyCircuitPowered(s,2),true);
  go(6,7);go(6,6);assert.equal(robbyBeltDirection(s,6,4),1);
  go(8,3);act('left');act('right');for(let i=0;i<30;i++)tick();
  assert.deepEqual([s.objects[1].x,s.objects[1].y],[9,5]);assert.equal(robbyCircuitPowered(s,3),true);
 }
 for(const p of s.tiles.flatMap((tile,i)=>tile==='heart'?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]))if(robbyTile(s,p.x,p.y)==='heart')go(p.x,p.y);
 const exit=s.tiles.indexOf('exit');go(exit%s.width,Math.floor(exit/s.width));assert.equal(s.hearts,8);assert.equal(s.phase,'won');
}
for(const level of [9,10])test(`switch workshop ${level+1} has a complete solution without false dead ends`,()=>solve(level));
test('all one hundred levels and switch instructions are localized in four languages',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 for(let level=0;level<ROBBY_LEVEL_COUNT;level++){const s=newRobby(robbyLevelRows(level));assert.equal(s.total,8);assert.equal(robbyHasPossibleRoute(s),true);}
 for(const field of ['level10','level11','level10Body','level11Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[field])).size,4);
});

test('one switch can reverse a belt and open a gate together; plate power alone never reverses belts',()=>{
 const s=newRobby(['##########','#Ra.(1I.E#','##########']);stepRobby(s,'right');
 assert.equal(robbyGateOpen(s,6,1),true);assert.equal(robbyBeltDirection(s,4,1),1);
 s.circuits![0].latched=false;s.objects.push({id:0,kind:'crate',x:5,y:1,moving:false});
 assert.equal(robbyGateOpen(s,6,1),true);assert.equal(robbyBeltDirection(s,4,1),-1);
});
test('workshop eleven detects an irrecoverable delivery past plate II',()=>{
 const s=newRobby(robbyPrototypeRows(10));s.player={x:2,y:8};
 s.objects[0].x=3;s.objects[0].y=5;s.objects[1].x=9;s.objects[1].y=5;
 s.tiles[6*s.width+3]='empty';for(let i=0;i<3;i++)stepRobby(s);
 assert.equal(s.phase,'playing');assert.equal(s.objects[0].y,6);
 assert.equal(robbyHasPossibleRoute(s),false);
});
