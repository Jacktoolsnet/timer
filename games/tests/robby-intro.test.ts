import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyIntroRows} from '../src/lib/robby-intro-levels.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';

/** Real walking/pushing inputs only. Navigation never moves cargo or grants hearts. */
function solve(level:number,delay=0,slow=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 const tick=(d?:Direction)=>{inputs.push(d);stepRobby(g,d);assert.notEqual(g.phase,'lost',`level ${level+1}, tick ${g.tick}`);assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${level+1} at ${g.player.x},${g.player.y}`);};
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
     if(t==='wall'||t==='brick'||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route in ${level+1} to ${x},${y} from ${g.player.x},${g.player.y}`);
   tick(path[0]);if(slow&&settle)wait(12);
  }
  assert.fail('navigation stalled');
 };
 wait(delay);
 if(level===2||level===5){go(5,5);go(4,4);tick('right');tick('left');wait(8);assert.ok(g.objects.some(o=>o.x===5&&o.y===5));}
 if(level===3){go(7,6);go(7,5);go(7,4);go(6,3);tick('right');tick('left');wait(8);assert.ok(g.objects.some(o=>o.x===7&&o.y===6));}
 if(level===4){go(7,5);go(7,4);go(7,3);tick('left');assert.equal(g.player.x,7,'the sphere cannot simply be pushed into the left wall');tick('right');wait(8);go(6,2);assert.ok(g.objects.some(o=>o.x===7&&o.y===5));}
 if(level===6){go(6,5);go(5,5);go(3,5);tick('right');go(4,4);}
 if(level===7){go(7,5);go(6,5);go(5,5);go(4,5);go(2,5);tick('right');tick('right');tick('right');assert.equal(robbyGateOpen(g,8,5),true);}
 if(level===8){go(4,5);go(4,4,false);tick('left');wait(8);assert.equal(robbyGateOpen(g,8,5),true);}
 if(level===9){go(4,5);go(4,4);go(4,3);tick('left');assert.equal(g.player.x,4,'the niche requires the known rolling rule');tick('right');wait(8);go(3,2);go(7,5);go(7,4,false);tick('left');wait(8);assert.equal(robbyGateOpen(g,10,5),true);}
 const hearts=g.tiles.flatMap((t,i)=>t==='heart'?[{x:i%g.width,y:Math.floor(i/g.width)}]:[]);
 for(const h of hearts)if(robbyTile(g,h.x,h.y)==='heart')go(h.x,h.y);
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,800);
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return g;
}
for(let level=0;level<10;level++){
 test(`new introduction ${level+1}: complete real-input solution, no false dead end, independent replay`,()=>{solve(level);});
 test(`new introduction ${level+1}: waiting and slow exploration do not invalidate the puzzle`,()=>{solve(level,1000,true);});
}
test('chapter one adds concepts gradually and omits every advanced mechanism and timed bonus',()=>{
 for(let level=0;level<10;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);assert.deepEqual(rows,robbyIntroRows(level));assert.equal(g.total,8);assert.equal(g.width,16);assert.equal(g.height,11);
  assert.equal(g.flowers?.length,0);assert.equal(g.mowers?.length,0);assert.equal(g.portals?.length,0);assert.equal(g.floors?.length,0);assert.equal(g.barriers?.length,0);assert.equal(g.magnets?.length,0);
  assert.ok(g.objects.every(o=>o.kind==='rock'||o.kind==='crate'));
  assert.ok(g.tiles.every(t=>!['switch','brick','belt-left','belt-right'].includes(t)));
  if(level<2)assert.equal(g.objects.length,0);
  if(level<6)assert.ok(g.objects.every(o=>o.kind==='rock'));
  assert.equal(g.circuits?.length,level<7?0:1);
  if(level>=7){assert.equal(g.circuits![0].plates.length,1);assert.equal(g.circuits![0].gates.length,1);}
  for(let y=1;y<10;y++)for(let x=1;x<15;x++)if(robbyTile(g,x,y)==='empty')assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'no pre-cleared tunnels');
 }
 assert.throws(()=>robbyIntroRows(-1));assert.throws(()=>robbyIntroRows(10));assert.throws(()=>robbyIntroRows(.5));
});
test('every introductory gate is an actual traversable doorway and its weight is necessary',()=>{
 for(const level of [7,8,9]){
  const g=solve(level),gate=g.circuits![0].gates[0];
  assert.ok(robbyTile(g,gate.x-1,gate.y)!=='wall'&&robbyTile(g,gate.x+1,gate.y)!=='wall','door has accessible sides');
  const plate=g.circuits![0].plates[0];g.objects=g.objects.filter(o=>o.x!==plate.x||o.y!==plate.y);
  assert.equal(robbyGateOpen(g,gate.x,gate.y),false);
  g.phase='playing';g.player={x:2,y:8};
  // Check geometry directly: route analysis is deliberately optimistic about
  // movable spare spheres and must not be used as an exact necessity solver.
  const pending=[g.player],seen=new Set<string>();
  for(let i=0;i<pending.length;i++)for(const [dx,dy] of Object.values(ROBBY_DELTAS)){
   const x=pending[i].x+dx,y=pending[i].y+dy,key=x+','+y,t=robbyTile(g,x,y);
   if(seen.has(key)||t==='wall'||t==='gate'&&!robbyGateOpen(g,x,y))continue;
   seen.add(key);pending.push({x,y});
  }
  const exit=g.tiles.indexOf('exit');assert.equal(seen.has(exit%g.width+','+Math.floor(exit/g.width)),false,'no walkable bypass around the closed gate');
 }
});
test('all four languages describe the new beginning rather than prototype test mechanisms',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const copy=robbyCampaignCopy(lang);assert.equal(copy.titles.length,100);
  assert.equal(new Set(copy.titles.slice(0,10)).size,10);
  for(let i=0;i<10;i++){assert.ok(copy.bodies[i].length>70);assert.ok(!/Bombe|bomb|bomba|bombe|Förderband|conveyor|Portal A/i.test(copy.bodies[i]));}
 }
});
