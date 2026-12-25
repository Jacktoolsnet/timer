import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';
import {robbyMachinesRows} from '../src/lib/robby-machines-levels.ts';

/** Authored solutions use real inputs only, replanning after every belt step. */
function solve(level:number,delay=0,slow=false,collectBonus=false,loseFoundation=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 let freightSteps=0;
 const protectedCells=new Set(level===20?['4,8']:[21,22,23].includes(level)?['3,8']:level===29?['10,4']:[]);
 const carried=new Set<number>();let toggles=0,blasts=0,cracks=0;

 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const event of g.events){if(event.kind==='convey'){for(const o of g.objects)if(o.x===event.x&&o.y===event.y){freightSteps++;carried.add(o.id);}}if(event.kind==='switch')toggles++;if(event.kind==='explode')blasts++;if(event.kind==='crack')cracks++;}assert.notEqual(g.phase,'lost',`crushed in ${level+1} at ${g.player.x},${g.player.y}, tick ${g.tick}`);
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
     if(!target&&(protectedCells.has(nx+','+ny)||t==='switch'||t==='fragile'||!collectBonus&&g.flowers?.some(f=>f.x===nx&&f.y===ny))||t==='wall'||t==='brick'||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route in ${level+1} to ${x},${y} from ${g.player.x},${g.player.y}`);
   tick(path[0]);if(slow&&settle&&!robbyBeltDirection(g,g.player.x,g.player.y))wait(12);
  }
  assert.fail('navigation stalled');
 };
 wait(delay);
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const release=(x:number,y:number,d:Direction,fragile=false)=>{go(x,y,false);tick(d);wait(fragile?50:35);};
 const reverse=(x:number,y:number)=>{go(x,y);tick('down');};
 switch(level){
 case 20:
  shaft(4,7,4);shaft(9,7,4);release(3,3,'left');assert.equal(robbyGateOpen(g,11,6),false);
  reverse(6,8);release(8,3,'right');break;
 case 21:case 22:case 23:
  shaft(3,7,4);
  if(level===23){shaft(7,7,6);go(8,6);shaft(9,6,4);}else shaft(9,7,4);
  release(5,3,'left',level>=22);
  if(loseFoundation){
   go(2,8);for(const d of ['right','left'] as Direction[]){inputs.push(d);stepRobby(g,d);}
   for(let i=0;i<10;i++){inputs.push(undefined);stepRobby(g);}
   assert.equal(g.phase,'playing');assert.ok(g.objects.some(o=>o.x===3&&o.y===8));assert.equal(robbyHasPossibleRoute(g),false);
   const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
   return {g,inputs,carried,toggles,blasts,cracks};
  }
  assert.equal(robbyGateOpen(g,11,6),false);
  reverse(6,8);release(7,3,'right',level===23);break;
 case 24:case 27:
  if(collectBonus){wait(28);go(2,7);go(12,7);}
  if(level===27){go(5,4);go(5,3,false);tick('left');wait(45);assert.equal(robbyTile(g,4,5),'empty');assert.equal(robbyTile(g,4,6),'empty');}
  shaft(4,7,level===27?5:4);
  if(level===27){go(3,4);go(5,5);go(5,4);}else shaft(5,7,4);
  shaft(11,7,4);
  release(3,3,'left',level===27);assert.equal(robbyGateOpen(g,13,5),false);
  release(7,3,'left',level===27);assert.equal(robbyGateOpen(g,13,5),false);
  reverse(8,8);release(9,3,'right');break;
 case 25:
  go(5,5);go(5,4,false);tick('right');tick('right');wait(30);assert.equal(robbyTile(g,4,5),'empty');
  shaft(4,7,4);shaft(9,7,4);release(3,3,'left');assert.equal(robbyGateOpen(g,11,6),false);release(8,3,'right');break;
 case 26:
  go(3,5);go(3,4);release(3,3,'left',true);assert.equal(robbyTile(g,4,5),'empty');
  shaft(4,7,4);shaft(10,7,4);release(6,3,'left');assert.equal(robbyGateOpen(g,12,6),false);
  reverse(8,8);release(8,3,'right');break;
 case 28:case 29:
  shaft(2,7,5);shaft(4,7,5);go(3,4);go(5,4);
  go(6,5);go(6,4);go(6,3,false);tick('down');tick('left');tick('left');wait(45);assert.equal(robbyTile(g,7,5),'empty');
  shaft(11,7,5);go(9,4);
  if(level===29)shaft(8,7,5);else reverse(9,8);
  assert.equal(robbyGateOpen(g,9,3),false,'rear freight stays locked during preparation');
  release(3,3,'left',true);assert.equal(robbyGateOpen(g,9,3),false,'one front weight cannot release the rear load');
  release(5,3,'left',true);assert.equal(robbyGateOpen(g,9,3),true);
  if(level===29){
   assert.ok(g.objects.some(o=>o.x===8&&o.y===7),'first rear load reaches its own plate');
   assert.ok(g.objects.some(o=>o.x===10&&o.y===3),'reserve moss deliberately holds the second rear load');
   assert.equal(robbyGateOpen(g,12,6),false,'one rear load is insufficient');
   reverse(9,8);release(10,4,'right');
  }
  break;
 }

 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${gate.x},${gate.y} in ${level+1}`);
 wait(40); // Safe receivers, not a race to run through a briefly open door.
 const hearts=g.tiles.flatMap((t,i)=>t==='heart'?[{x:i%g.width,y:Math.floor(i/g.width)}]:[]);
 for(const h of hearts)if(robbyTile(g,h.x,h.y)==='heart')go(h.x,h.y);
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,collectBonus?1000:800);
 assert.ok(freightSteps>=2);assert.equal(carried.size,g.objects.filter(o=>o.kind==='crate').length,'every freight load must actually ride a conveyor');
 assert.ok(toggles>=([25].includes(level)?0:1));assert.equal(blasts,level>=25?1:0);assert.equal(cracks,[0,0,1,2,0,0,1,3,3,3][level-20]);
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return {g,inputs,carried,toggles,blasts,cracks};
}


for(let level=20;level<30;level++){
 test(`continuation ${level+1}: authored real-input solution, no false dead end, independent replay`,()=>{solve(level);});
 test(`continuation ${level+1}: slow preparation and long pauses remain safe`,()=>{solve(level,1000,true);});
}
for(let level=20;level<30;level++)test(`continuation ${level+1}: all conveyor phases`,()=>{for(const delay of [1,2,25])solve(level,delay);});
test('chapter three never resets below level 20: every level needs at least two genuine freight deliveries',()=>{
 const baseline=newRobby(robbyLevelRows(19));assert.equal(baseline.objects.length,2);
 const crates=[2,2,2,2,3,2,2,3,3,4];
 for(let level=20;level<30;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);assert.deepEqual(rows,robbyMachinesRows(level));
  assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.objects.filter(o=>o.kind==='crate').length,crates[level-20]);
  assert.equal(g.circuits!.reduce((n,c)=>n+c.plates.length,0),crates[level-20]);
  assert.ok(g.tiles.some(t=>t.startsWith('belt-')));
  assert.equal(g.objects.filter(o=>o.kind==='bomb').length,level>=25?1:0);
  assert.equal(g.flowers?.length,level===24?2:0);
  assert.equal(g.mowers?.length,0);assert.equal(g.portals?.length,0);assert.equal(g.barriers?.length,0);assert.equal(g.magnets?.length,0);
  // A routing switch MUST NOT be an alternative source for a weighted exit.
  for(const c of g.circuits??[])if(c.plates.length)assert.equal(c.switches?.length??0,0);
  for(let y=1;y<10;y++)for(let x=1;x<15;x++)if(robbyTile(g,x,y)==='empty')assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'all paths start covered in moss');
 }
 assert.throws(()=>robbyMachinesRows(19));assert.throws(()=>robbyMachinesRows(30));assert.throws(()=>robbyMachinesRows(20.5));
});
test('level 21 changes only the second routing decision, rather than adding all new mechanics',()=>{
 const g=newRobby(robbyLevelRows(20));assert.equal(g.objects.length,2);assert.equal(g.floors?.length,0);assert.equal(g.flowers?.length,0);
 assert.equal(g.circuits?.find(c=>c.channel===1)?.plates.length,2);
 assert.equal(g.circuits?.find(c=>c.channel===2)?.switches?.length,1);
});
test('level 25 keeps its three required deliveries even when optional flowers expire',()=>{solve(24,0,false,true);solve(24,1000,true);});
test('each normal freight gate is necessary and never bypassed just by changing belt direction',()=>{
 for(let level=20;level<28;level++){
  const {g:completed}=solve(level),g=newRobby(robbyLevelRows(level));Object.assign(g,robbySnapshot(completed));
  g.phase='playing';g.player={x:2,y:9};
  const c=g.circuits!.find(c=>c.plates.length)!;
  for(const gate of c.gates){
   assert.notEqual(robbyTile(g,gate.x-1,gate.y),'wall');assert.notEqual(robbyTile(g,gate.x+1,gate.y),'wall');
  }
  for(const load of g.objects){
   const check=newRobby(robbyLevelRows(level));Object.assign(check,robbySnapshot(g));check.objects=check.objects.filter(o=>o.id!==load.id);
   assert.equal(robbyHasPossibleRoute(check),false,`each of the ${g.objects.length} weights matters in ${level+1}`);
  }
 }
});
test('finale freight gates hold cargo deliberately; their two front weights really release the rear stage',()=>{solve(28);solve(29);});
test('all blast outlets require their bomb, not a decorative cracked wall',()=>{
 for(let level=25;level<30;level++){
  const g=newRobby(robbyLevelRows(level));g.objects=g.objects.filter(o=>o.kind!=='bomb');
  assert.equal(robbyHasPossibleRoute(g),false,`blast is required in ${level+1}`);
 }
});
test('ten unique translated titles and substantive hints describe the continuation',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const copy=robbyCampaignCopy(lang);assert.equal(new Set(copy.titles).size,100);
  for(let i=20;i<30;i++){assert.ok(copy.bodies[i].length>100);assert.equal(new Set((['de','en','es','fr'] as const).map(l=>robbyCampaignCopy(l).bodies[i])).size,4);}
 }
});

test('removing the known moss foundation loses a required shared-line weight and triggers dead-end detection',()=>{solve(21,0,false,false,true);});
