import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyLevelRows,robbyGateOpen,robbyPlatePressed,robbyMagnetPull,ROBBY_MOWER_TICKS,ROBBY_LEVEL_COUNT,ROBBY_DELTAS,type Direction,type RobbyGame} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
const advance=(s:RobbyGame,n:number)=>{for(let i=0;i<n;i++)stepRobby(s);};
const lane=()=>newRobby(['##########','#R.....hE#','#.rmm....#','##########']);

test('mowers parse headings and snapshot directions/wrecks are deep copies',()=>{
 const s=newRobby(['##########','#Rrvlu.hE#','##########']);assert.deepEqual(s.mowers?.map(m=>m.direction),['right','down','left','up']);
 const c=robbySnapshot(s);c.mowers![0].direction='left';assert.equal(s.mowers![0].direction,'right');
 s.wrecks=[{id:4,x:2,y:2,tick:1}];const w=robbySnapshot(s);w.wrecks![0].x=0;assert.equal(s.wrecks[0].x,2);
});
test('a mower waits seven ticks, clears one moss cell and does not change player moves/hearts',()=>{
 const s=lane();assert.equal(ROBBY_MOWER_TICKS,7);advance(s,6);assert.equal(s.mowers![0].x,2);stepRobby(s);
 assert.equal(s.mowers![0].x,3);assert.equal(robbyTile(s,3,2),'empty');assert.equal(s.moves,0);assert.equal(s.hearts,0);assert.ok(s.events.some(e=>e.kind==='mow'));
});
test('blocked forward steps choose a new heading in place without moving diagonally',()=>{
 const s=lane();s.mowers![0].x=8;advance(s,7);assert.notEqual(s.mowers![0].direction,'right');assert.equal(s.mowers![0].x,8);assert.equal(s.mowers![0].y,2);
});
test('hearts, exits and transport portals block mowers without being consumed',()=>{
 for(const tile of ['heart','exit','transport'] as const){const s=lane();s.tiles[2*s.width+3]=tile;advance(s,7);assert.equal(s.mowers![0].x,2);assert.equal(robbyTile(s,3,2),tile);}
});
test('Robby and mowers block one another without pushing or damage',()=>{
 const s=lane();s.player={x:3,y:2};stepRobby(s,'left');assert.equal(s.player.x,3);assert.equal(s.mowers![0].x,2);
 advance(s,6);assert.equal(s.mowers![0].x,2);assert.notEqual(s.mowers![0].direction,'right');assert.equal(s.phase,'playing');
});
test('two mowers cannot overlap or swap even on the same tick',()=>{
 const s=newRobby(['##########','#R.....hE#','#.rl.....#','##########']);advance(s,7);assert.deepEqual(s.mowers?.map(m=>m.x),[2,3]);assert.equal(new Set(s.mowers?.map(m=>`${m.x},${m.y}`)).size,2);
});
test('mowers toggle a switch once on entry, never while idling',()=>{
 const s=newRobby(['##########','#R.....hE#','#.ra.I...#','##########']);advance(s,7);assert.equal(s.circuits![0].latched,true);advance(s,6);assert.equal(s.circuits![0].latched,true);
});
test('mowers press plates and hold occupied gates/laser barriers open safely',()=>{
 const s=newRobby(['##########','#R.....hE#','#.r1.I...#','##########']);advance(s,7);assert.equal(robbyPlatePressed(s,3,2),true);assert.equal(robbyGateOpen(s,5,2),true);
 s.mowers![0].x=5;assert.equal(robbyGateOpen(s,5,2),true);
 const q=lane();q.tiles[2*q.width+3]='barrier';advance(q,7);assert.equal(q.mowers![0].x,2);assert.notEqual(q.mowers![0].direction,'right');
});
test('belts carry mowers and switches activate on carried entry, without double movement',()=>{
 const s=newRobby(['##########','#R.....hE#','#.>a.I...#','##########']);s.mowers=[{id:0,x:2,y:2,direction:'right'}];advance(s,3);assert.equal(s.mowers[0].x,3);assert.equal(s.circuits![0].latched,true);
 const q=lane();q.tiles[2*q.width+3]='belt-right';q.tick=20;stepRobby(q);assert.equal(q.mowers![0].x,3);
});
test('a mower cracks fragile floor and survives its later disappearance like Robby',()=>{
 const s=lane();s.tiles[2*s.width+3]='fragile';s.floors=[{x:3,y:2}];advance(s,7);assert.equal(s.floors[0].breakAt,19);advance(s,12);assert.equal(robbyTile(s,3,2),'empty');
});
test('falling rocks crush mowers after the initial warning tick; cargo stays solid',()=>{
 const s=newRobby(['##########','#R.O...hE#','#..r.....#','##########']);stepRobby(s);assert.equal(s.mowers!.length,1);stepRobby(s);
 assert.equal(s.mowers!.length,0);assert.equal(s.objects[0].y,2);assert.equal(s.wrecks!.length,1);assert.ok(s.events.some(e=>e.kind==='mower-break'));assert.equal(s.phase,'playing');
});
test('falling bomb impact and timed explosions destroy mowers without resetting fuses',()=>{
 const s=newRobby(['##########','#R.D...hE#','#..r.....#','##########']);stepRobby(s);stepRobby(s);assert.equal(s.mowers!.length,0);assert.equal(s.objects.length,0);assert.ok(s.events.some(e=>e.kind==='explode'));
 const q=lane();q.objects=[{id:1,kind:'bomb',x:3,y:2,moving:false,fuse:1}];stepRobby(q);assert.equal(q.mowers!.length,0);
});
test('mowers block magnet sight and are not attracted or affected by gravity',()=>{
 const s=newRobby(['##########','#R.....hE#','#.Or.M...#','#........#','##########']);assert.equal(robbyMagnetPull(s,2,2),0);advance(s,6);assert.equal(s.mowers![0].y,2);
});
test('lost games freeze mowers; restart restores position and direction',()=>{
 const s=lane();s.phase='lost';const copy=robbySnapshot(s);advance(s,20);assert.deepEqual(robbySnapshot(s),copy);assert.deepEqual(lane().mowers,[{id:0,x:2,y:2,direction:'right'}]);
});
test('route check keeps a remote mower-operated switch and plate available',()=>{
 const s=newRobby(['#############','#R.#r.a#..hE#','#..#...I...##','#############']);assert.equal(robbyHasPossibleRoute(s),false); // Robby is permanently boxed in, helper cannot remove walls.
 const q=newRobby(['############','#R.I.r.a.hE#','############']);assert.equal(robbyHasPossibleRoute(q),true);q.mowers=[];assert.equal(robbyHasPossibleRoute(q),false);
 const p=newRobby(['############','#R.I.r1..hE#','############']);assert.equal(robbyHasPossibleRoute(p),true);p.mowers=[];assert.equal(robbyHasPossibleRoute(p),false);
});
function solver(level:number){
 const s=newRobby(robbyPrototypeRows(level));let ticks=0;
 const tick=(d?:Direction)=>{stepRobby(s,d);assert.ok(++ticks<1500);assert.notEqual(s.phase,'lost');assert.equal(robbyHasPossibleRoute(s),true,`level ${level+1}, tick ${s.tick}`);};
 const go=(tx:number,ty:number)=>{
  let attempts=0;
  while(s.player.x!==tx||s.player.y!==ty){
   assert.ok(++attempts<250,`stuck ${tx},${ty}`);
   const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=`${p.x},${p.y}`;if(seen.has(key))continue;seen.add(key);if(p.x===tx&&p.y===ty){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const x=p.x+dx,y=p.y+dy,t=robbyTile(s,x,y);
     if(['wall','brick','magnet'].includes(t)||s.objects.some(o=>o.x===x&&o.y===y)||s.mowers?.some(m=>m.x===x&&m.y===y)||t==='gate'&&!robbyGateOpen(s,x,y)||t==='exit'&&s.hearts!==s.total||level===18&&(x===7&&y===6||x===6&&y===5&&!(tx===6&&ty===5)))continue;
     queue.push({x,y,path:[...p.path,d]});
    }
   }
   if(!path?.length){tick();continue;}tick(path[0]);
  }
 };
 return {s,tick,go};
}
test('the garden helper workshop has a full eight-heart solution with live mowing and gate changes',()=>{
 const {s,go,tick}=solver(17);
 for(const [x,y] of [[2,2],[4,2],[2,8],[6,8]])go(x,y);
 go(7,5);if(!s.circuits![0].latched){go(7,4);go(7,5);}
 // The helper may reach the switch itself; wait for its deterministic opening.
 for(let n=0;!robbyGateOpen(s,8,5)&&n<150;n++)tick();
 go(10,5);for(let i=0;i<s.tiles.length;i++)if(s.tiles[i]==='heart')go(i%s.width,Math.floor(i/s.width));go(14,1);assert.equal(s.phase,'won');
});
test('uninvited help can be stopped by a timed sphere drop, preserving the plate and solving all hearts',()=>{
 const {s,go,tick}=solver(18);go(5,8);go(5,5);
 while(s.mowers![0].x!==6||s.mowers![0].y!==6)tick();
 go(6,5);go(5,5);tick();assert.equal(s.mowers!.length,0);assert.equal(robbyPlatePressed(s,7,5),true);
 for(let i=0;i<s.tiles.length;i++)if(s.tiles[i]==='heart')go(i%s.width,Math.floor(i/s.width));go(14,1);assert.equal(s.phase,'won');
});
test('an unopposed mower can undermine a weighted plate and close its gate',()=>{
 const s=newRobby(robbyPrototypeRows(18));for(let n=0;n<1500&&robbyTile(s,7,6)!=='empty';n++)stepRobby(s);advance(s,2);assert.equal(robbyTile(s,7,6),'empty');assert.equal(robbyPlatePressed(s,7,5),false);assert.equal(robbyGateOpen(s,9,5),false);
});
test('one hundred workshops and both mower descriptions are complete in four languages',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 for(let level=0;level<ROBBY_LEVEL_COUNT;level++){const s=newRobby(robbyLevelRows(level));assert.equal(s.total,8);assert.equal(robbyHasPossibleRoute(s),true);}
 for(const key of ['level18','level19','level18Body','level19Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[key])).size,4);
});

test('a bomb impact removes nearby cargo before later gravity processing, without ghost fall events',()=>{
 const s=newRobby(['##########','#R.....hE#','#..DO....#','#..r.....#','##########']);s.objects.find(o=>o.kind==='bomb')!.moving=true;
 stepRobby(s);assert.equal(s.objects.length,0);assert.equal(s.mowers!.length,0);assert.equal(s.events.some(e=>e.kind==='fall'),false);
});

test('the garden helper leaves wall-following and changes direction even on open moss',()=>{
 const s=newRobby(robbyPrototypeRows(17)),visited=new Set<string>();let openTurns=0;
 for(let tick=0;tick<700;tick++){
  const m=s.mowers![0],direction=m.direction,[dx,dy]=ROBBY_DELTAS[direction],open=robbyTile(s,m.x+dx,m.y+dy)==='moss';
  stepRobby(s);if(direction!==m.direction&&open)openTurns++;visited.add(`${m.x},${m.y}`);
 }
 assert.ok(openTurns>=8);assert.ok(visited.size>=30);assert.ok(visited.has('6,7'));
});
test('identical inputs and a snapshot replay preserve the mower random stream',()=>{
 const a=newRobby(robbyPrototypeRows(17)),b=newRobby(robbyPrototypeRows(17));
 for(let i=0;i<123;i++){stepRobby(a);stepRobby(b);}assert.deepEqual(robbySnapshot(a),robbySnapshot(b));
 const c={...robbySnapshot(a),events:[]};for(let i=0;i<120;i++){stepRobby(a);stepRobby(c);}assert.deepEqual(robbySnapshot(a),robbySnapshot(c));
 assert.ok((a.mowers![0].actions??0)>0);assert.ok(a.mowers![0].rng!==undefined);
});
