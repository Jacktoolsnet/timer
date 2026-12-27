import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction,type RobbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

/** Real inputs reproduce the bottom-right stranded crate from the level-60
 * screenshot. Never move a weight or edit terrain directly in the fixture. */
export function robby60Workshop(wrong=false){
 const g=newRobby(robbyLevelRows(59)),inputs:(Direction|undefined)[]=[];
 const protectedCells=new Set(['11,8']);let mistake=false,jam:RobbySnapshot|undefined;
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);assert.notEqual(g.phase,'lost');
  if(!mistake)assert.equal(robbyHasPossibleRoute(g),true,`false dead end at tick ${g.tick}`);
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
   assert.ok(path?.length,`no route to ${x},${y} from ${JSON.stringify(g.player)}`);tick(path[0]);
  }
  assert.fail('navigation stalled');
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const push=(d:Direction,n=1)=>{for(let i=0;i<n;i++){tick(d);wait();}};
 const release=(x:number,y:number,d:Direction)=>{go(x,y);tick(d);wait(50);};
 shaft(5,7,5);go(7,5);push('left');
 go(12,9);
 if(wrong){mistake=true;go(13,9);tick('left');wait();jam=robbySnapshot(g);}
 else{go(12,8);go(14,8);push('left');}
 go(14,8);go(14,7);release(14,6,'left');
 shaft(7,5,3);go(9,3);push('left');go(8,3);shaft(9,5,3);
 for(const x of [5,3]){release(x,2,'right');go(10,7);push('right');go(7,3);push('right');}
 shaft(4,9,7);go(1,7);push('right',2);shaft(11,4,2);go(13,2);push('left');protectedCells.delete('11,8');
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 wait(80);
 return {g,go,inputs,jam};
}

