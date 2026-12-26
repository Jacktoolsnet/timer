import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

/** Actual level-57 inputs, including both freight channels and the dropped A receiver.
 * Do not change any object, terrain, gate or robot coordinates in the snapshot. */
function workshop(){
 const g=newRobby(robbyLevelRows(56)),inputs:(Direction|undefined)[]=[];
 const protectedCells=new Set(['4,8','9,5','8,5','3,4']);let expected:boolean|undefined=true;
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);assert.notEqual(g.phase,'lost');
  if(expected!==undefined)assert.equal(robbyHasPossibleRoute(g),expected,`tick ${g.tick}: ${g.player.x},${g.player.y}`);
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
   assert.ok(path?.length,`no route to ${x},${y} from ${JSON.stringify(g.player)} ${JSON.stringify(g.objects)}`);tick(path[0]);
  }
  assert.fail('navigation stalled');
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const push=(d:Direction,n=1)=>{for(let i=0;i<n;i++){tick(d);wait();}};
 const release=(x:number,y:number,d:Direction)=>{go(x,y);tick(d);wait(50);};
 const deliveries=(wrong=false)=>{
  shaft(7,5,4);go(8,4);go(10,4);
  if(wrong){shaft(10,6,4);go(8,4);push('right');}else push('left',2);
  if(!wrong)shaft(10,6,4);release(2,2,'right');
  if(!wrong){go(8,4);push('right');protectedCells.delete('9,5');go(9,5);}
  else{
   expected=undefined;protectedCells.delete('9,5');go(9,5);
   for(let i=0;i<4;i++)tick('down');tick('right');wait();
   assert.equal(robbyHasPossibleRoute(g),true,'before the second lower delivery, retain the isolated load as a possible replacement');
  }
  go(3,7);push('right');protectedCells.delete('4,8');
  go(4,9);go(4,8);go(3,8);go(1,8);push('right',2);
  shaft(8,9,7);go(6,7);push('right');
  if(wrong){assert.equal(robbyHasPossibleRoute(g),false,'the second lower delivery permanently jams the only replacement');expected=false;}
  protectedCells.delete('9,5');go(9,5);push('right');wait(30);
  protectedCells.delete('3,4');shaft(3,5,4);go(4,4);go(10,2);release(9,2,'right');go(5,4);push('left');
  shaft(13,5,2);go(11,2);push('right');
 };
 const finish=()=>{
  for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
  const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));assert.equal(g.phase,'won');
  const replay=newRobby(robbyLevelRows(56));for(const d of inputs)stepRobby(replay,d);
  assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 };
 return {g,tick,wait,go,push,shaft,protectedCells,deliveries,finish};
}


test('57: a dropped upper receiver cannot be reused for the missing upper plate, even with seven crates left',()=>{
 const p=workshop();p.deliveries(true);
 for(let i=0;i<p.g.tiles.length;i++)if(p.g.tiles[i]==='heart')p.go(i%p.g.width,Math.floor(i/p.g.width));
 p.go(7,4);p.wait(80);
 assert.equal(p.g.phase,'playing');assert.equal(p.g.hearts,8);assert.equal(p.g.objects.length,7);
 assert.ok(p.g.objects.some(o=>o.x===8&&o.y===9)&&p.g.objects.some(o=>o.x===9&&o.y===9));
 assert.ok(!p.g.objects.some(o=>o.x===7&&o.y===5));
 assert.equal(robbyTile(p.g,2,3),'belt-right','unrelated source conveyors must not disable joint supply checks');
 assert.equal(robbyGateOpen(p.g,12,7),true);assert.equal(robbyGateOpen(p.g,13,7),false);assert.equal(robbyGateOpen(p.g,14,7),true);
 const before=robbySnapshot(p.g);assert.equal(robbyHasPossibleRoute(p.g),false);assert.deepEqual(robbySnapshot(p.g),before);
});

test('57: the upper receiver delivered left and the following A crate delivered right win the complete level',()=>{
 const p=workshop();p.deliveries();p.finish();
});
