import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyCircuitPowered,robbyGateOpen,ROBBY_FRAGILE_TICKS,ROBBY_LEVEL_COUNT,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyFloorPose} from '../src/lib/robby-floor.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';

test('fragile floor parses, snapshots independently and remains intact until Robby steps on it',()=>{
 const s=newRobby(['#######','#RF..E#','#######']);for(let i=0;i<30;i++)stepRobby(s);
 assert.equal(robbyTile(s,2,1),'fragile');assert.equal(s.floors![0].breakAt,undefined);
 stepRobby(s,'right');assert.equal(s.floors![0].breakAt,s.tick+ROBBY_FRAGILE_TICKS);
 assert.equal(robbyTile(s,2,1),'fragile');assert.ok(s.events.some(e=>e.kind==='crack'));
 const copy=robbySnapshot(s);copy.floors![0].breakAt=1;assert.notEqual(s.floors![0].breakAt,1);
});
test('leaving and revisiting never reset the deadline; the broken cell stays walkable',()=>{
 const s=newRobby(['#######','#RF..E#','#######']);stepRobby(s,'right');const at=s.floors![0].breakAt!;
 stepRobby(s,'left');stepRobby(s,'right');assert.equal(s.floors![0].breakAt,at);assert.equal(s.events.some(e=>e.kind==='crack'),false);
 while(s.tick<at-1)stepRobby(s);assert.equal(robbyTile(s,2,1),'fragile');stepRobby(s);
 assert.equal(robbyTile(s,2,1),'empty');assert.equal(s.floors![0].brokenAt,at);assert.equal(s.phase,'playing');
 assert.ok(s.events.some(e=>e.kind==='crumble'));stepRobby(s,'left');stepRobby(s,'right');assert.equal(s.phase,'playing');
 stepRobby(s);assert.equal(s.events.some(e=>e.kind==='crumble'||e.kind==='crack'),false);
});
test('resting cargo is supported and cannot trigger a plate by itself',()=>{
 for(const symbol of ['C','O','D']){
  const s=newRobby(['#######',`#..${symbol}..#`,'#mmFmm#','#R...E#','#######']);
  for(let i=0;i<30;i++)stepRobby(s);
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,1]);assert.equal(s.floors![0].breakAt,undefined);
 }
});
test('cargo cannot be pushed or conveyed into an intact fragile floor',()=>{
 const s=newRobby(['########','#RCF..E#','########']);stepRobby(s,'right');assert.equal(s.player.x,1);assert.equal(s.objects[0].x,2);
 const t=newRobby(['########','#R.>F.E#','########']);t.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});
 for(let i=0;i<9;i++)stepRobby(t);assert.equal(t.objects[0].x,3);assert.equal(t.floors![0].breakAt,undefined);
});
test('a conveyor carries Robby onto fragile floor and starts its delayed fracture',()=>{
 const s=newRobby(['#######','#R>F.E#','#######']);stepRobby(s,'right');stepRobby(s);stepRobby(s);
 assert.equal(s.player.x,3);assert.equal(s.floors![0].breakAt,s.tick+ROBBY_FRAGILE_TICKS);assert.equal(robbyTile(s,3,1),'fragile');
});
test('a delayed fracture releases a crate through a prepared shaft after Robby escapes',()=>{
 const s=newRobby(['#######','#..C..#','#RmFmm#','#mm.mm#','#mmmmE#','#######']);
 stepRobby(s,'right');stepRobby(s,'right');stepRobby(s,'left');const at=s.floors![0].breakAt!;
 while(s.tick<at-1)stepRobby(s);assert.equal(s.objects[0].y,1);stepRobby(s);assert.equal(s.objects[0].y,2);
 stepRobby(s);assert.equal(s.objects[0].y,3);assert.equal(s.phase,'playing');
});
test('waiting under a breaking support still gives the normal warning tick, then crushes Robby',()=>{
 const s=newRobby(['#######','#..C..#','#RmFmm#','#mmmmE#','#######']);stepRobby(s,'right');stepRobby(s,'right');
 while(s.tick<s.floors![0].breakAt!)stepRobby(s);assert.equal(s.phase,'playing');assert.equal(s.objects[0].moving,true);
 stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'crush');
});
test('a bomb released by a broken support keeps the existing falling and contact-explosion rules',()=>{
 const s=newRobby(['#######','#.#D#.#','#RmFmm#','#mmmmE#','#######']);stepRobby(s,'right');stepRobby(s,'right');
 while(s.tick<s.floors![0].breakAt!)stepRobby(s);assert.equal(s.phase,'playing');stepRobby(s);
 assert.equal(s.phase,'lost');assert.equal(s.death,'blast');assert.equal(s.objects.length,0);
});
test('explosions break fragile floor immediately and never cause a second timer collapse',()=>{
 const s=newRobby(['#########','#R....FE#','#....D..#','#########']);s.objects[0].fuse=1;stepRobby(s);
 assert.equal(robbyTile(s,6,1),'empty');assert.equal(s.floors![0].brokenAt,1);assert.equal(s.phase,'playing');
 for(let i=0;i<30;i++)stepRobby(s);assert.equal(s.events.some(e=>e.kind==='crumble'),false);
});
test('fracture drawing grows through stages, collapses once and respects reduced motion',()=>{
 const f={x:1,y:1,breakAt:15};assert.equal(robbyFloorPose(f,3).stage,1);
 assert.equal(robbyFloorPose(f,8).stage,2);assert.equal(robbyFloorPose(f,13).stage,3);
 const broken={...f,brokenAt:15};assert.equal(robbyFloorPose(broken,15).visible,true);
 assert.equal(robbyFloorPose(broken,19).visible,false);assert.equal(robbyFloorPose(broken,15,0,true).visible,false);
 assert.equal(robbyFloorPose({x:1,y:1},0).stage,0);assert.equal(robbyFloorPose(f,30).progress,1);
});

function solve(level:number){
 const s=newRobby(robbyPrototypeRows(level));let cracks=0,crumbles=0;
 const tick=(d?:Direction)=>{stepRobby(s,d);cracks+=s.events.filter(e=>e.kind==='crack').length;crumbles+=s.events.filter(e=>e.kind==='crumble').length;
  assert.notEqual(s.phase,'lost',`lost at ${s.player.x},${s.player.y}`);assert.equal(robbyHasPossibleRoute(s),true,`false dead end at ${s.player.x},${s.player.y}`);};
 const settle=()=>{for(let i=0;i<ROBBY_FRAGILE_TICKS+18;i++)tick();};
 const act=(d:Direction)=>{const before=s.moves;tick(d);assert.ok(s.moves>before,`blocked ${d} at ${s.player.x},${s.player.y}`);};
 const go=(x:number,y:number)=>{
  for(let attempt=0;attempt<120;attempt++){
   if(s.player.x===x&&s.player.y===y)return;
   const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i];if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]] as const){
     const nx=p.x+dx,ny=p.y+dy,key=nx+','+ny,tile=robbyTile(s,nx,ny);
     if(seen.has(key)||tile==='wall'||tile==='brick'||tile==='gate'&&!robbyGateOpen(s,nx,ny)||tile==='exit'&&s.hearts!==s.total||s.objects.some(o=>o.x===nx&&o.y===ny)||s.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     seen.add(key);queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);act(path![0]);
  }
  assert.fail('route did not converge');
 };
 if(level===7){
  go(3,7);go(4,7);settle(); // Safe first encounter: no falling cargo above.
  go(6,5);go(5,4);act('right');act('left');settle();
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[6,6]);assert.equal(robbyCircuitPowered(s,1),true);
 }else{
  go(4,4);go(4,5);go(3,3);act('left');act('right');settle();
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[4,6]);assert.equal(robbyCircuitPowered(s,1),true);
  go(7,5);go(7,6);go(8,4);act('right');act('left');settle();
  assert.deepEqual([s.objects[1].x,s.objects[1].y],[7,7]);assert.equal(robbyCircuitPowered(s,2),true);
 }
 for(const p of s.tiles.flatMap((tile,i)=>tile==='heart'?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]))if(robbyTile(s,p.x,p.y)==='heart')go(p.x,p.y);
 const exit=s.tiles.indexOf('exit');go(exit%s.width,Math.floor(exit/s.width));assert.equal(s.hearts,8);assert.equal(s.phase,'won');assert.ok(cracks>=2);assert.ok(crumbles>=2);
}
for(const level of [7,8])test(`fragile workshop ${level+1} has a complete solution with no false dead end`,()=>solve(level));
test('all one hundred workshops and fragile instructions have four complete translations',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 for(const field of ['level8','level9','level8Body','level9Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[field])).size,4);
 for(const c of Object.values(robbyCopy))assert.ok(c.rules.includes('2.16')||c.rules.includes('2,16'));
});


test('route analysis allows a fragile support to release an otherwise trapped crate',()=>{
 const s=newRobby(['#######','#R#hE.#','#..C#.#','#..F..#','###...#','#######']);
 for(const d of ['down','down','right','right','left'] as const){stepRobby(s,d);assert.equal(robbyHasPossibleRoute(s),true);}
 for(let i=0;i<ROBBY_FRAGILE_TICKS+4;i++){stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);}
 for(const d of ['up','right','up','right'] as const){stepRobby(s,d);assert.equal(robbyHasPossibleRoute(s),true);}
 assert.equal(s.phase,'won');
});
test('a broken support below plate II still detects an irrecoverable missed plate in workshop nine',()=>{
 const s=newRobby(robbyPrototypeRows(8));s.objects[0].x=4;s.objects[0].y=6;s.objects[1].x=7;s.objects[1].y=7;
 s.player={x:6,y:8};s.tiles[8*s.width+6]='empty';s.tiles[8*s.width+7]='fragile';s.floors!.push({x:7,y:8});
 assert.equal(robbyHasPossibleRoute(s),true);stepRobby(s,'right');stepRobby(s,'left');
 for(let i=0;i<ROBBY_FRAGILE_TICKS+4;i++)stepRobby(s);
 assert.equal(s.phase,'playing');assert.equal(s.objects[1].y,8);assert.equal(robbyHasPossibleRoute(s),false);
});
