import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

/** Actual level-56 inputs, including the A demolition, B deliveries and reversed C order.
 * Do not change any object, terrain, gate or robot coordinates in the snapshot. */
function workshop(){
 const g=newRobby(robbyLevelRows(55)),inputs:(Direction|undefined)[]=[];
 const protectedCells=new Set(['9,3','9,8','9,9','10,8','10,9']);let jam=false;
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);assert.notEqual(g.phase,'lost');
  assert.equal(robbyHasPossibleRoute(g),!(jam&&g.objects.some(o=>o.x===8&&o.y===7)&&!g.objects.some(o=>o.moving)),`tick ${g.tick}: ${g.player.x},${g.player.y}`);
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
 const release=(x:number,y:number,d:Direction)=>{go(x,y);tick(d);wait(50);};
 const prepare=()=>{
  go(8,4);release(3,2,'right');assert.equal(robbyTile(g,8,5),'empty');
  go(7,1);go(8,9);go(14,9);
  go(11,9);go(11,8);go(13,8);push('left');
  go(12,8);go(13,9);go(13,8);release(6,2,'right');go(11,8);push('right');
  shaft(7,9,7);go(6,7);go(4,7);push('right',2);wait(20);
  shaft(3,9,7);go(1,7);push('right');
 };
 const block=()=>{
  shaft(8,7,2);go(9,2);go(11,2);
  for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
  go(11,2);push('left');jam=true;push('left');
 };
 const finish=()=>{
  for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
  const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));assert.equal(g.phase,'won');
  const replay=newRobby(robbyLevelRows(55));for(const d of inputs)stepRobby(replay,d);
  assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 };
 return {g,tick,wait,go,push,shaft,protectedCells,prepare,block,finish};
}


test('56: premature delivery blocks the pushing side of the still-needed C cargo',()=>{
 const p=workshop();p.prepare();p.block();
 p.go(9,6);
 assert.deepEqual(p.g.player,{x:9,y:6});
 assert.ok(p.g.objects.some(o=>o.x===8&&o.y===7)&&p.g.objects.some(o=>o.x===9&&o.y===7));
 assert.equal(p.g.objects.length,6);assert.equal(robbyTile(p.g,9,8),'moss');
 assert.equal(robbyGateOpen(p.g,12,3),false);
 assert.equal(robbyGateOpen(p.g,13,3),true);assert.equal(robbyGateOpen(p.g,14,3),true);
 p.wait(80);
 const before=robbySnapshot(p.g);assert.equal(robbyHasPossibleRoute(p.g),false);assert.deepEqual(robbySnapshot(p.g),before);
 assert.equal(p.g.hearts,8);
});

test('56: dispatching C before supplying III remains a complete, deterministic solution',()=>{
 const p=workshop();p.prepare();p.go(4,3);p.go(10,7);p.go(8,7);p.push('right');p.wait(20);
 p.go(6,3);p.push('left');
 p.shaft(8,7,2);p.go(9,2);p.go(11,2);p.push('left',2);p.finish();
});
