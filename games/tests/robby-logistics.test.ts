import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';
import {robbyLogisticsRows} from '../src/lib/robby-logistics-levels.ts';

/** Authored solutions use real inputs only, replanning after every belt step. */
function solve(level:number,delay=0,slow=false,missPlate=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 let freightSteps=0;
 const beltHeights=new Set<number>();
 const protectedCells=new Set(level===15?['7,7']:level===19?['4,8']:[]);
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const event of g.events)if(event.kind==='convey'&&g.objects.some(o=>o.x===event.x&&o.y===event.y)){freightSteps++;beltHeights.add(event.y);}assert.notEqual(g.phase,'lost',`crushed in ${level+1} at ${g.player.x},${g.player.y}, tick ${g.tick}`);
  assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${level+1} at ${g.player.x},${g.player.y}, tick ${g.tick}`);
 };
 const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
 const go=(x:number,y:number,settle=true)=>{
  for(let tries=0;tries<200;tries++){
   if(g.player.x===x&&g.player.y===y)return;
   const queue=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const nx=p.x+dx,ny=p.y+dy,t=robbyTile(g,nx,ny),target=nx===x&&ny===y;
     if(!target&&protectedCells.has(nx+','+ny)||t==='wall'||t==='brick'||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route in ${level+1} to ${x},${y} from ${g.player.x},${g.player.y}`);
   tick(path[0]);if(slow&&settle&&!robbyBeltDirection(g,g.player.x,g.player.y))wait(12);
  }
  assert.fail('navigation stalled');
 };
 wait(delay);
 switch(level){
 case 10:go(3,5);go(4,5);go(5,5);go(7,5);tick('left');tick('left');tick('left');break;
 case 11:go(6,7);go(6,6);go(6,5);go(6,4);go(5,4);go(3,4);tick('right');tick('right');wait(8);break;
 case 12:go(6,5);go(5,4);go(4,4,false);tick('left');wait(24);break;
 case 13:go(5,4);go(9,4);go(8,4,false);tick('right');wait(24);break;
 case 14:go(3,6);go(4,6);go(6,6);tick('left');tick('left');break;
 case 15:
  go(7,6);go(7,5);go(7,4);go(8,4);go(4,3,false);tick('left');wait(24);break;
 case 16:go(8,5);go(8,4);go(6,3);go(5,3);go(3,3);tick('right');tick('right');wait(24);break;
 case 17:go(5,6);go(5,7);go(4,6);go(7,5);go(7,4);go(8,4);go(4,3,false);tick('left');wait(30);break;
 case 18:
  go(5,5);go(4,5);go(2,5);tick('right');tick('right');wait(5);assert.equal(robbyGateOpen(g,7,5),true);
  go(11,6);go(11,5);go(11,4);go(9,3,false);tick('left');wait(30);break;
 case 19:
  go(4,7);go(4,6);go(4,5);go(4,4);go(6,7);go(6,6);go(6,5);go(6,4);
  if(missPlate){
   go(4,8);go(4,6);go(3,3,false);tick('left');
   // Stop requiring a route once the real mistake makes it impossible.
   for(let i=0;i<24;i++)stepRobby(g);
   assert.equal(g.phase,'playing');assert.equal(robbyHasPossibleRoute(g),false);
   assert.ok(g.objects.some(o=>o.x===4&&o.y===8));return g;
  }
  go(3,3,false);tick('left');wait(24);assert.equal(robbyGateOpen(g,10,5),false,'one of the two weights is insufficient');
  go(8,3,false);tick('right');wait(24);break;
 }
 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${gate.x},${gate.y} in ${level+1}`);
 wait(40); // Safe receivers, not a race to run through a briefly open door.
 const hearts=g.tiles.flatMap((t,i)=>t==='heart'?[{x:i%g.width,y:Math.floor(i/g.width)}]:[]);
 for(const h of hearts)if(robbyTile(g,h.x,h.y)==='heart')go(h.x,h.y);
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,800);
 if(![10,11,14].includes(level))assert.ok(freightSteps>0,'the intended delivery actually rides its conveyor');
 if(level===17){assert.ok(beltHeights.has(4));assert.ok(beltHeights.has(6));}
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return g;
}
for(let level=10;level<20;level++){
 test(`logistics ${level+1}: real-input solution, no false dead end, independent replay`,()=>{solve(level);});
 test(`logistics ${level+1}: long pauses and slow exploration remain solvable`,()=>{solve(level,1000,true);});
}
test('removing the finale foundation loses its required crate and is recognized as a dead end',()=>{solve(19,0,false,true);});
test('chapter two introduces only fixed conveyors; no advanced machine or bonus deadline',()=>{
 for(let level=10;level<20;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);assert.deepEqual(rows,robbyLogisticsRows(level));assert.equal(g.total,8);assert.equal(g.width,16);assert.equal(g.height,11);
  assert.equal(g.flowers?.length,0);assert.equal(g.mowers?.length,0);assert.equal(g.portals?.length,0);assert.equal(g.floors?.length,0);assert.equal(g.barriers?.length,0);assert.equal(g.magnets?.length,0);
  assert.ok(g.objects.every(o=>o.kind==='crate'));assert.equal(g.objects.length,level<18?1:2);
  assert.ok(g.tiles.every(t=>!['switch','brick','fragile'].includes(t)));
  assert.equal(g.tiles.some(t=>t.startsWith('belt-')),![10,11,14].includes(level));
  for(let y=1;y<10;y++)for(let x=1;x<15;x++)if(robbyTile(g,x,y)==='empty')assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'no pre-cleared moss tunnels');
 }
 assert.throws(()=>robbyLogisticsRows(9));assert.throws(()=>robbyLogisticsRows(20));assert.throws(()=>robbyLogisticsRows(10.5));
});
test('every logistics gate has accessible sides, a real purpose and no walkable bypass',()=>{
 for(let level=10;level<20;level++){
  const g=solve(level);g.phase='playing';g.player={x:2,y:9};g.objects=[];
  for(const c of g.circuits??[])for(const gate of c.gates){
   assert.notEqual(robbyTile(g,gate.x-1,gate.y),'wall');assert.notEqual(robbyTile(g,gate.x+1,gate.y),'wall');
   assert.equal(robbyGateOpen(g,gate.x,gate.y),false);
  }
  assert.equal(robbyHasPossibleRoute(g),false,'without weights the exit cannot be reached');
 }
});

for(const level of [12,13,15,16,17,18,19])test(`logistics ${level+1}: all conveyor starting phases have safe real-input solutions`,()=>{
 for(const delay of [1,2,25])solve(level,delay);
});
test('chapter two has ten new titles and actionable hints in all four languages',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const copy=robbyCampaignCopy(lang);assert.equal(copy.titles.length,100);assert.equal(new Set(copy.titles).size,100);
  for(let i=10;i<20;i++){
   assert.ok(copy.bodies[i].length>100);assert.ok(!/Bombe|bomb|bomba|bombe|Schalter|switch|interrupteur|interruptor|Laser|laser|portal|portail/i.test(copy.bodies[i]));
   assert.equal(new Set((['de','en','es','fr'] as const).map(l=>robbyCampaignCopy(l).bodies[i])).size,4);
  }
 }
});

test('workshop 19 has a safe side access to prepare the receiver before releasing its crate',()=>{
 for(const delay of [0,1,2,1000]){
  const g=newRobby(robbyLevelRows(18));
  const tick=(d?:Direction)=>{stepRobby(g,d);assert.equal(g.phase,'playing');assert.equal(robbyHasPossibleRoute(g),true);};
  const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
  const go=(x:number,y:number)=>{
   assert.ok(g.player.x===x||g.player.y===y,'explicit straight segments, no hidden navigation shortcut');
   for(let i=0;g.player.x!==x||g.player.y!==y;i++){
    assert.ok(i<20,'side path must not be blocked');
    tick(g.player.x<x?'right':g.player.x>x?'left':g.player.y<y?'down':'up');
   }
   wait(20); // Preparation never depends on Robby beating the conveyor.
  };
  wait(delay);
  for(const [x,y] of [[2,7],[1,7],[1,4],[5,4],[5,5],[4,5],[4,4],[2,4],[2,5]])go(x,y);
  tick('right');tick('right');assert.equal(robbyGateOpen(g,7,5),true);
  for(const [x,y] of [[4,4],[6,4],[6,5],[8,5],[8,6],[11,6],[11,4],[11,3],[10,3]])go(x,y);
  assert.ok(g.objects.some(o=>o.x===9&&o.y===2),'the second crate remains on its moss support throughout preparation');
  assert.equal(robbyTile(g,9,3),'moss');assert.equal(robbyTile(g,10,6),'empty');
  for(const y of [4,5])assert.equal(robbyTile(g,11,y),'empty','receiving shaft can be fully cleared first');
  tick('left');tick('right');wait(30);
  assert.ok(g.objects.some(o=>o.x===11&&o.y===6));assert.equal(robbyGateOpen(g,12,5),true);
 }
});
