import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyNetworkRows} from '../src/lib/robby-network-levels.ts';

/** Human-executable plans. No object/terrain edits and no raising weights by
 * repeated upward pushes. Go merely chooses ordinary cardinal walking inputs. */
function solve(level:number,delay=0,slow=false,flowers=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 let cargoWarps=0,robotWarps=0,blasts=0;const deliveries=new Set<number>();
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);}}
  blasts+=g.events.filter(e=>e.kind==='explode').length;
  assert.notEqual(g.phase,'lost',`crushed in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects})}`);
  assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects})}`);
 };
 const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
 const go=(x:number,y:number,settle=true)=>{
  for(let tries=0;tries<300;tries++){
   if(g.player.x===x&&g.player.y===y)return;
   const queue=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const nx=p.x+dx,ny=p.y+dy,t=robbyTile(g,nx,ny),target=nx===x&&ny===y;
     if(['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||!flowers&&g.flowers?.some(f=>f.x===nx&&f.y===ny))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     const warp=robbyTransportTarget(g,nx,ny),to=warp??{x:nx,y:ny};
     if(warp&&(g.objects.some(o=>o.x===to.x&&o.y===to.y)||g.objects.some(o=>o.x===to.x&&o.y===to.y-1)))continue;
     queue.push({...to,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route in ${level+1} to ${x},${y} from ${g.player.x},${g.player.y}: ${JSON.stringify(g.objects)}`);
   tick(path[0]);if(slow&&settle&&!robbyBeltDirection(g,g.player.x,g.player.y))wait(12);
  }
  assert.fail('navigation stalled');
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const push=(d:Direction,n=1)=>{for(let i=0;i<n;i++){tick(d);wait(12);}};
 const release=(x:number,y:number,d:Direction,fragile=false)=>{go(x,y,false);tick(d);wait(fragile?50:35);};
 wait(delay);
 switch(level){
 case 30:
  shaft(5,8,6);go(4,6);go(2,6);push('right',2);
  go(14,1);go(13,4);go(13,3);release(13,2,'right');
  shaft(8,6,3);release(10,2,'left',true);break;
 case 31:
  go(12,2);shaft(12,5,3);go(3,3);release(3,2,'left',true);
  go(8,8);go(9,8);go(6,8);push('right',2);
  shaft(13,9,8);release(13,7,'right');break;
 case 32:
  go(5,3);go(5,2);go(4,2);go(2,2);push('right',2);
  shaft(2,9,7);go(7,3);release(7,2,'left');
  go(5,7);go(6,7);go(8,7);push('left',2);break;
 case 33:
  shaft(5,7,5);go(4,5);go(2,5);push('right',2);
  go(3,8);go(12,3);release(12,2,'right',true);
  shaft(9,6,4);release(7,3,'right',true);break;
 case 34:
  shaft(5,8,6);go(4,6);go(2,6);push('right',2);
  go(12,6);go(13,6);go(10,6);push('right',2);
  go(7,3);go(7,2);release(7,1,'left');
  go(7,5); // The quiet inner garden still requires the single portal pair.
  if(flowers){wait(28);go(4,8);go(10,8);}break;
 case 35:
  go(9,3);shaft(8,5,3);shaft(10,6,3);
  go(10,8);go(11,8);go(8,8);push('right',2);assert.equal(robbyGateOpen(g,7,8),true);
  release(3,2,'left',true);assert.ok(g.objects.some(o=>o.x===9&&o.y===3),'first freight waits on its supported portal dock');
  go(10,3);push('left');assert.ok(g.objects.some(o=>o.x===8&&o.y===5));
  release(5,2,'right',true);assert.ok(g.objects.some(o=>o.x===9&&o.y===3),'the same dock accepts a second delivery');
  go(8,3);push('right');assert.ok(g.objects.some(o=>o.x===10&&o.y===6));break;
 case 36:
  go(10,2);go(12,4);go(11,4);shaft(9,6,4);push('right',2);
  go(10,4);go(10,3);go(3,3);release(3,2,'left',true);
  assert.ok(g.objects.some(o=>o.x===10&&o.y===4),'incoming freight uses the emptied receiving dock');
  go(11,4);push('left');assert.ok(g.objects.some(o=>o.x===9&&o.y===6));
  shaft(6,9,8);release(6,7,'right');break;
 case 37:
  go(4,7);go(5,7);go(2,7);push('right',2);
  go(7,4);go(3,3);release(3,2,'left',true);assert.equal(robbyTile(g,8,4),'empty');
  shaft(12,4,2);go(11,2);go(9,2);push('right',2);
  go(12,6);go(12,9);shaft(11,9,8);release(11,7,'right');break;
 case 38:
  shaft(5,6,2);go(4,6);go(2,3);release(2,2,'right',true);
  assert.ok(g.objects.some(o=>o.x===4&&o.y===2),'portal delivery rests above the work floor, not on the lower crate');
  go(2,6);push('right',2);go(5,5);go(7,6);go(8,6);go(9,6);
  go(9,3);go(8,3);go(8,2);release(8,1,'left');
  go(4,6);push('right',2);tick('left');wait(12);tick('left');wait(12);
  assert.ok(g.objects.some(o=>o.x===7&&o.y===6&&o.id===2),'the lower crate is parked, not thrown straight onto II');
  go(3,2);push('right');assert.ok(g.objects.some(o=>o.x===5&&o.y===6));
  go(6,6);push('right',2);assert.ok(g.objects.some(o=>o.x===9&&o.y===6&&o.id===2),'the same travelling crate completes its second job');break;
 case 39:
  shaft(4,4,2);go(3,2);go(1,2);push('right',2);
  go(9,2);go(11,4);go(11,3);shaft(14,4,2);go(12,2);push('right');
  release(5,2,'right',true);assert.ok(g.circuits?.find(c=>c.channel===1)?.plates.every(p=>g.objects.some(o=>o.x===p.x&&o.y===p.y)),'both I receivers are genuinely supplied');
  go(8,8);go(8,7,false);tick('right');tick('right');wait(35);assert.equal(robbyTile(g,7,8),'empty');
  shaft(12,9,7);release(12,6,'right');break;
 }
 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${level+1} at ${gate.x},${gate.y}`);
 wait(100);
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,flowers?1000:800);
 assert.equal(g.objects.length,level===39?4:3);
 assert.ok(g.objects.every(o=>g.circuits?.some(c=>c.plates.some(p=>o.x===p.x&&o.y===p.y))),'every surviving weight has a real job');
 if(![30,34].includes(level))assert.ok(cargoWarps>=1,'freight really travels through the single portal pair');
 if([30,34].includes(level))assert.ok(robotWarps>=1,'the inspection annex really requires a portal visit');
 assert.equal(blasts,[37,39].includes(level)?1:0);
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return {g,inputs,cargoWarps,deliveries,robotWarps,blasts};
}
for(let level=30;level<40;level++){
 test(`network workshop ${level+1}: complete real-input solution without false dead ends`,()=>{solve(level);});
 test(`network workshop ${level+1}: slow preparation and long pauses remain safe`,()=>{solve(level,1000,true);});
 test(`network workshop ${level+1}: all conveyor starting phases`,()=>{for(const delay of [1,2,25])solve(level,delay);});
}

test('network boards are separate authored layouts and reject invalid indices',()=>{
 assert.equal(new Set(Array.from({length:10},(_,i)=>robbyNetworkRows(i+30).join('\n'))).size,10);
 assert.throws(()=>robbyNetworkRows(29));assert.throws(()=>robbyNetworkRows(40));assert.throws(()=>robbyNetworkRows(30.5));
});
