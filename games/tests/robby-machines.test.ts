import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';
import {robbyMachinesRows} from '../src/lib/robby-machines-levels.ts';

/** Authored solutions use real inputs only, replanning after every belt step. */
function solve(level:number,delay=0,slow=false,collectBonus=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 let freightSteps=0;
 const beltHeights=new Set<number>();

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
     if(!target&&(t==='switch'||t==='fragile'||!collectBonus&&g.flowers?.some(f=>f.x===nx&&f.y===ny))||t==='wall'||t==='brick'||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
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
 case 20:go(4,6);go(5,6);break;
 case 21:go(4,7);go(5,7);go(10,5);go(8,5);tick('right');break;
 case 22:go(5,4,false);tick('left');wait(16);break;
 case 23:go(5,7);go(5,6);go(5,5);go(5,4);go(5,3,false);tick('left');wait(16);break;
 case 24:
  if(collectBonus){wait(28);go(3,7);go(5,7);}
  go(5,5);go(6,5);break;
 case 25:go(7,5);go(6,4);go(7,4,false);tick('left');tick('left');wait(24);break;
 case 26:go(8,6);go(8,5);go(8,4);go(7,3);go(8,3,false);tick('left');tick('left');wait(24);break;
 case 27:go(4,6);go(5,6);go(11,5);go(10,4);go(11,4,false);tick('left');tick('left');wait(24);break;
 case 28:go(6,6);go(6,5);go(6,4);go(5,4);go(4,4);go(4,3,false);tick('left');wait(30);break;
 case 29:
  go(6,5);go(5,4);go(6,4,false);tick('left');tick('left');wait(24);
  go(10,7);go(10,6);go(10,5);go(10,4);go(10,3,false);tick('left');wait(16);break;
 }

 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${gate.x},${gate.y} in ${level+1}`);
 wait(40); // Safe receivers, not a race to run through a briefly open door.
 const hearts=g.tiles.flatMap((t,i)=>t==='heart'?[{x:i%g.width,y:Math.floor(i/g.width)}]:[]);
 for(const h of hearts)if(robbyTile(g,h.x,h.y)==='heart')go(h.x,h.y);
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,collectBonus?1000:800);
 if(level===28)assert.ok(freightSteps>0,'the fragile support feeds the intended conveyor');
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return g;
}

for(let level=20;level<30;level++){
 test(`machines ${level+1}: real-input solution, no false dead end, independent replay`,()=>{solve(level);});
 test(`machines ${level+1}: long pauses and slow safe exploration remain solvable`,()=>{solve(level,1000,true);});
}
for(const delay of [1,2,25])test(`fragile conveyor works in every starting phase (${delay})`,()=>{solve(28,delay);});
test('chapter three introduces its rules separately and never requires a bonus',()=>{
 for(let level=20;level<30;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);assert.deepEqual(rows,robbyMachinesRows(level));
  assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.mowers?.length,0);assert.equal(g.portals?.length,0);assert.equal(g.barriers?.length,0);assert.equal(g.magnets?.length,0);
  assert.equal(g.flowers?.length,level===24?2:0);
  assert.equal(g.objects.some(o=>o.kind==='bomb'),[25,26,27,29].includes(level));
  assert.equal(!!g.floors?.length,[22,23,28,29].includes(level));
  assert.ok(g.objects.length<=2);
  for(let y=1;y<10;y++)for(let x=1;x<15;x++)if(robbyTile(g,x,y)==='empty')assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'all paths start covered in moss');
 }
 assert.throws(()=>robbyMachinesRows(19));assert.throws(()=>robbyMachinesRows(30));assert.throws(()=>robbyMachinesRows(20.5));
});
test('the rest workshop offers two collectible flowers, but survives their complete expiry',()=>{solve(24,0,false,true);solve(24,1000,true);});
test('a persistent switch stays on when left and switches off only on re-entry',()=>{
 const g=newRobby(robbyLevelRows(20));
 for(const d of ['right','right','up','up','up','right'] as Direction[])stepRobby(g,d);
 assert.equal(robbyGateOpen(g,8,5),true);
 for(let i=0;i<1000;i++)stepRobby(g);
 assert.equal(robbyGateOpen(g,8,5),true);stepRobby(g,'left');stepRobby(g,'left');
 assert.equal(robbyGateOpen(g,8,5),false);
});
test('each gate separates reachable rooms and every circuit is necessary',()=>{
 for(const level of [20,21,22,23,24,27,28,29]){
  const completed=solve(level);
  for(const circuit of completed.circuits??[]){
   const g=newRobby(robbyLevelRows(level));Object.assign(g,robbySnapshot(completed));
   g.phase='playing';g.player={x:2,y:9};
   const c=g.circuits!.find(c=>c.channel===circuit.channel)!;c.latched=false;c.switches=[];
   g.objects=g.objects.filter(o=>!c.plates.some(p=>o.x===p.x&&o.y===p.y));
   for(const gate of c.gates){
    assert.notEqual(robbyTile(g,gate.x-1,gate.y),'wall');assert.notEqual(robbyTile(g,gate.x+1,gate.y),'wall');
    assert.equal(robbyGateOpen(g,gate.x,gate.y),false);
   }
   assert.equal(robbyHasPossibleRoute(g),false,`circuit ${c.channel} in ${level+1} cannot be bypassed`);
  }
 }
});
test('every cracked passage requires its bomb; losing the only bomb is a dead end',()=>{
 for(const level of [25,26,27,29]){
  const g=newRobby(robbyLevelRows(level));g.objects=g.objects.filter(o=>o.kind!=='bomb');
  assert.equal(robbyHasPossibleRoute(g),false,`blast is required in ${level+1}`);
 }
});
test('an unprepared blast shaft detonates too high and is recognized as unwinnable',()=>{
 const g=newRobby(robbyLevelRows(26));
 const inputs:Direction[]=['right','right','right','right','up','up','up','up','up','up','right','right','left','left'];
 for(const d of inputs)stepRobby(g,d);
 for(let i=0;i<30;i++)stepRobby(g);
 assert.equal(g.phase,'playing');assert.equal(g.objects.length,0);assert.equal(robbyTile(g,9,6),'brick');assert.equal(robbyHasPossibleRoute(g),false);
});
test('ten unique chapter-three titles, chapter names and actionable hints exist in four languages',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const copy=robbyCampaignCopy(lang);assert.equal(new Set(copy.titles).size,100);
  for(let i=20;i<30;i++){
   assert.ok(copy.bodies[i].length>100);assert.equal(new Set((['de','en','es','fr'] as const).map(l=>robbyCampaignCopy(l).bodies[i])).size,4);
  }
 }
});
