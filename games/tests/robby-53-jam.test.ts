import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

/** Actual level-53 inputs, including the initially stacked cargo and A freight.
 * Do not change any object, terrain, gate or robot coordinates in the snapshot. */
function workshop(){
 const g=newRobby(robbyLevelRows(52)),inputs:(Direction|undefined)[]=[];
 const protectedCells=new Set(['7,5','4,6']);let possible=true;
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);assert.notEqual(g.phase,'lost');
  assert.equal(robbyHasPossibleRoute(g),possible,`tick ${g.tick}: ${g.player.x},${g.player.y}`);
 };
 const wait=(n=12)=>{for(let i=0;i<n;i++)tick();};
 const go=(x:number,y:number)=>{
  for(let tries=0;tries<200;tries++){
   if(g.player.x===x&&g.player.y===y)return;
   const queue=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const nx=p.x+dx,ny=p.y+dy,t=robbyTile(g,nx,ny),target=nx===x&&ny===y;
     if(protectedCells.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&t==='fragile'||t==='exit'&&g.hearts!==g.total||t==='gate'&&!robbyGateOpen(g,nx,ny)||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     const warp=robbyTransportTarget(g,nx,ny),to=warp??{x:nx,y:ny};
     if(warp&&g.objects.some(o=>o.x===to.x&&(o.y===to.y||o.y===to.y-1)))continue;
     queue.push({...to,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);tick(path[0]);
  }
  assert.fail('navigation stalled');
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const push=(d:Direction,n=1)=>{for(let i=0;i<n;i++){tick(d);wait();}};
 const firstDelivery=()=>{
  go(1,9);go(1,8);go(1,7);go(3,7);push('left');
  shaft(11,5,3);go(13,3);push('left');
  assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===5));
 };
 const secondDelivery=()=>{go(4,8);go(3,8);go(1,8);push('right',2);};
 const jam=()=>{go(13,3);possible=false;tick('left');wait(80);};
 const finish=()=>{
  for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
  const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));assert.equal(g.phase,'won');
  const replay=newRobby(robbyLevelRows(52));for(const d of inputs)stepRobby(replay,d);
  assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 };
 return {g,tick,wait,go,push,shaft,protectedCells,firstDelivery,secondDelivery,jam,finish};
}

test('53: the second left delivery is stranded above the first, not an available sixth weight',()=>{
 const p=workshop();p.firstDelivery();p.secondDelivery();p.jam();
 assert.deepEqual(p.g.player,{x:12,y:3});assert.equal(p.g.phase,'playing');assert.equal(p.g.objects.length,6);
 assert.ok(p.g.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===4));
 assert.ok(p.g.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===5));
 const before=robbySnapshot(p.g);assert.equal(robbyHasPossibleRoute(p.g),false);assert.deepEqual(robbySnapshot(p.g),before);
});

test('53: the photographed stack is also detected with the other five weights already supplied',()=>{
 const p=workshop();p.firstDelivery();
 // This alternative is legal: the upper crate goes to I, the sphere to III.
 p.go(8,4);p.go(6,4);p.push('right');p.protectedCells.delete('7,5');p.go(7,5);p.go(6,5);p.go(4,5);p.push('right',2);
 p.shaft(11,9,7);p.go(13,7);p.push('left');
 p.secondDelivery();p.jam();
 assert.ok(p.g.objects.some(o=>o.kind==='crate'&&o.x===8&&o.y===5));
 assert.equal(p.g.objects.filter(o=>p.g.circuits?.some(c=>c.plates.some(s=>s.x===o.x&&s.y===o.y))).length,5);
});

test('53: reversing the unloading order is legal if the second crate goes right; the full level is winnable',()=>{
 const p=workshop();p.firstDelivery();p.shaft(13,5,3);p.secondDelivery();p.go(11,3);p.push('right');
 p.protectedCells.delete('7,5');p.go(7,5);p.tick('left');p.wait(35);
 p.go(6,5);p.go(4,5);p.push('right',3);
 p.shaft(11,9,7);p.go(13,7);p.push('left');p.finish();
});
