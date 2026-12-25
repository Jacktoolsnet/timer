import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';
import {robbyMachinesRows} from '../src/lib/robby-machines-levels.ts';

/** Authored solutions use real inputs only, replanning after every belt step. */
function solve(level:number,delay=0,slow=false,collectBonus=false,upperFirst=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 let freightSteps=0,parkedAt=0;const beltHeights=new Set<number>();const carried=new Set<number>();let toggles=0,blasts=0,cracks=0;
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const event of g.events){if(event.kind==='convey'){for(const o of g.objects)if(o.x===event.x&&o.y===event.y){freightSteps++;carried.add(o.id);beltHeights.add(event.y);}}if(event.kind==='switch')toggles++;if(event.kind==='explode')blasts++;if(event.kind==='crack')cracks++;}assert.notEqual(g.phase,'lost',`crushed in ${level+1} at ${g.player.x},${g.player.y}, tick ${g.tick}`);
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
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const release=(x:number,y:number,d:Direction,fragile=false)=>{go(x,y,false);tick(d);wait(fragile?50:35);};
 switch(level){
 case 20:
  shaft(5,6,3);go(4,3);go(2,3);tick('right');tick('right');wait(12);assert.equal(robbyGateOpen(g,7,5),true);
  shaft(8,7,5);go(10,4);release(10,3,'right');break;
 case 21:
  shaft(4,8,6);go(6,5);go(6,4);shaft(10,6,4);
  release(4,3,'left');assert.equal(robbyGateOpen(g,10,9),false);release(12,3,'right');break;
 case 22:
  shaft(5,7,3);go(4,3);go(2,3);tick('right');tick('right');wait(12);
  shaft(13,7,5);go(12,4);go(3,8);tick('left');release(12,3,'right');break;
 case 23:
  {const lower=()=>{go(2,8);go(3,8);go(5,8);tick('left');tick('left');wait(5);assert.equal(robbyGateOpen(g,7,8),true);};
  const upper=()=>{shaft(5,6,4);release(3,3,'left',true);};
  if(upperFirst){upper();lower();}else{lower();upper();}break;}
 case 24:
  if(collectBonus){wait(28);go(2,5);go(4,2);}
  shaft(5,5,3);go(4,3);go(2,3);tick('right');tick('right');wait(12);
  go(8,5);go(8,4);release(8,3,'left',true);
  go(13,5);go(13,4);release(12,3,'right');break;
 case 25:
  go(8,4);go(8,3,false);tick('right');tick('right');wait(30);assert.equal(robbyTile(g,8,5),'empty');
  shaft(5,8,6);go(4,6);go(2,6);tick('right');tick('right');wait(12);
  shaft(7,9,7);go(8,7);go(10,7);tick('left');wait(15);break;
 case 26:
  go(7,6);go(7,5);go(4,4);go(6,8);tick('down');release(4,3,'left',true);assert.equal(robbyTile(g,8,6),'empty');
  shaft(4,8,7);go(3,7);go(1,7);tick('right');tick('right');wait(12);
  shaft(12,7,5);go(11,4);release(11,3,'right');break;
 case 27: {
  // Every push is followed by a generous pause: no two quick keypresses or
  // outrunning a falling stack are needed, even inside the occupied doorway.
  const push=()=>{tick('right');wait(12);};
  shaft(5,5,3);go(4,5);go(4,3);go(2,5);
  push();push();assert.ok(g.objects.some(o=>o.id===1&&o.x===5&&o.y===5));
  if(upperFirst){
   // The reported order remains safe: release the upper load while the lower
   // one is still on I, wait, then push the lower one through the gate.
   release(2,2,'right',true);wait(100);
   assert.ok(g.objects.some(o=>o.id===0&&o.x===4&&o.y===3),'early delivery waits on stone, not on the lower crate');
  }
  go(5,4);go(7,5);go(8,5);go(4,5);push();push();parkedAt=inputs.length;tick('left');wait(12);tick('left');wait(12);
  assert.ok(g.objects.some(o=>o.x===7&&o.y===5&&o.id===1),'the original lower crate is parked beyond the gate');assert.equal(robbyGateOpen(g,6,4),false);
  if(!upperFirst)release(2,2,'right',true);
  assert.ok(g.objects.some(o=>o.id===0&&o.x===4&&o.y===3));wait(50);
  go(3,3);push();assert.ok(g.objects.some(o=>o.id===0&&o.x===5&&o.y===5));assert.equal(robbyGateOpen(g,6,4),true);
  go(6,5);push();assert.ok(g.objects.some(o=>o.id===1&&o.x===8&&o.y===5),'the same crate completes the second job');break;
 }
 case 28:
  shaft(4,4,2);go(3,2);go(1,2);tick('right');tick('right');wait(12);assert.equal(robbyGateOpen(g,11,5),false);
  go(9,3);go(8,3);go(6,3);tick('right');tick('right');wait(8);assert.equal(robbyGateOpen(g,11,5),true);assert.ok(g.objects.some(o=>o.x===11&&o.y===5),'moss buffers the released load until the lower receiver is prepared');
  shaft(8,8,7);release(11,6,'left');break;
 case 29:
  shaft(4,4,2);go(3,2);go(1,2);tick('right');tick('right');wait(12);
  go(12,4);go(12,3);release(10,2,'left',true);
  go(8,8);go(8,7,false);tick('right');tick('down');tick('right');wait(30);assert.equal(robbyTile(g,7,8),'empty');
  go(10,9);go(10,8);release(10,7,'left',true);break;
 }

 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${gate.x},${gate.y} in ${level+1}`);
 wait(40); // Safe receivers, not a race to run through a briefly open door.
 const hearts=g.tiles.flatMap((t,i)=>t==='heart'?[{x:i%g.width,y:Math.floor(i/g.width)}]:[]);
 for(const h of hearts)if(robbyTile(g,h.x,h.y)==='heart')go(h.x,h.y);
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,collectBonus?1000:800);
 if(level!==25)assert.ok(freightSteps>=1);assert.ok(g.objects.every(o=>g.circuits?.some(c=>c.plates.some(p=>p.x===o.x&&p.y===o.y))),'every surviving weight has a real purpose');
 assert.equal(toggles,[0,0,1,0,0,0,1,0,0,0][level-20]);assert.equal(blasts,[0,0,0,0,0,1,1,0,0,1][level-20]);assert.equal(cracks,[0,0,0,1,1,0,1,1,0,2][level-20]);
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return {g,inputs,carried,beltHeights,toggles,blasts,cracks,parkedAt};
}


for(let level=20;level<30;level++){
 test(`spatial workshop ${level+1}: real-input solution, no false dead end, independent replay`,()=>{solve(level);});
 test(`spatial workshop ${level+1}: slow preparation and long pauses remain safe`,()=>{solve(level,1000,true);});
 test(`spatial workshop ${level+1}: all conveyor phases`,()=>{for(const delay of [1,2,25])solve(level,delay);});
}

test('chapter three varies its wall architecture, not just load and fragile-support counts',()=>{
 const masks=Array.from({length:10},(_,i)=>robbyLevelRows(i+20).slice(1,10).map(r=>r.slice(1,15).split('').map(s=>s==='#')));
 // A structural regression guard, not a numerical claim that a puzzle is fun.
 // Reject minor edits and mirrored copies of another workshop's wall plan.
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++)for(const mirrorX of [false,true])for(const mirrorY of [false,true]){
  let different=0;for(let y=0;y<9;y++)for(let x=0;x<14;x++)if(masks[i][y][x]!==masks[j][mirrorY?8-y:y][mirrorX?13-x:x])different++;
  assert.ok(different>=20,`wall plans ${i+21}/${j+21} are too similar (${different} cells)`);
 }
 assert.notEqual(robbyMachinesRows(20)[5][7],'#','two workrooms have a real connecting doorway');
 assert.equal(robbyMachinesRows(22)[4].slice(6,11),'##E##','solid central vault, not another parallel railway');
 assert.equal(robbyMachinesRows(29)[5],'##############J#','four rooms around a cross-shaped wall');
});

test('the first three workshops retain two meaningful loads but have different transport patterns',()=>{
 const a=solve(20),b=solve(21),c=solve(22);
 assert.equal(a.carried.size,1,'ledge pushing and a single leftward belt');
 assert.equal(b.carried.size,2,'both the terraced crate and sphere ride belts');
 assert.ok(b.beltHeights.has(4)&&b.beltHeights.has(6),'a genuine handover between two heights');
 assert.equal(c.toggles,1,'a separate routing switch on the outer loop');
 assert.equal(c.carried.size,1,'the other side is a manually supplied vertical shaft');
 for(const r of [a,b,c])assert.equal(r.g.objects.length,2);
});

test('the side wings can be supplied in either order, without a timing shortcut',()=>{
 for(const delay of [0,1,2,1000])solve(23,delay,false,false,true);
});

test('level 28 safely stages an early upper delivery before moving the lower crate off plate I',()=>{
 for(const delay of [0,1,2,25,1000])solve(27,delay,true,false,true);
});

test('the three work halls retain all three required deliveries even when collecting optional flowers',()=>{
 solve(24,0,false,true);
 solve(24,1000,true);
});

test('all spatial workshops retain the chapter-two baseline without prematurely introducing later machinery',()=>{
 for(let level=20;level<30;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);
  assert.deepEqual(rows,robbyMachinesRows(level));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.ok(g.objects.filter(o=>o.kind!=='bomb').length>=2);
  assert.equal(g.mowers?.length,0);assert.equal(g.magnets?.length,0);assert.equal(g.barriers?.length,0);assert.equal(g.portals?.length,0);
  assert.equal(g.flowers?.length,level===24?2:0);assert.equal(robbyHasPossibleRoute(g),true);
  for(let y=1;y<10;y++)for(let x=1;x<15;x++)if(robbyTile(g,x,y)==='empty')assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'ordinary passages start covered in moss');
  for(const c of g.circuits??[])if(c.switches?.length){assert.equal(c.gates.length,0,'routing switch cannot bypass an objective gate');assert.equal(c.plates.length,0);}
  for(const c of g.circuits??[])for(const gate of c.gates){
   assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,gate.x+dx,gate.y+dy)!=='wall').length>=2,'no decorative gate enclosed by walls');
  }
 }
 assert.throws(()=>robbyMachinesRows(19));assert.throws(()=>robbyMachinesRows(30));assert.throws(()=>robbyMachinesRows(20.5));
});

test('each bomb opens a genuine architectural bottleneck, not an optional decoration',()=>{
 for(const level of [25,26,29]){
  const g=newRobby(robbyLevelRows(level));g.objects=g.objects.filter(o=>o.kind!=='bomb');
  assert.equal(robbyHasPossibleRoute(g),false,`workshop ${level+1} cannot bypass its cracked partition`);
 }
});

test('freight remains necessary after every workshop has been explored, not just while collecting hearts',()=>{
 for(let level=20;level<30;level++){
  const {g}=solve(level);g.phase='playing';g.player=newRobby(robbyLevelRows(level)).player;g.objects=[];
  assert.equal(robbyHasPossibleRoute(g),false,`exit ${level+1} needs its freight circuits`);
 }
});

test('a prematurely detonated bomb leaves the crosswall intact and is recognized as a dead end',()=>{
 const g=newRobby(robbyLevelRows(25));stepRobby(g,'down');for(let i=0;i<8;i++)stepRobby(g,'right');
 for(let i=0;i<40;i++)stepRobby(g);
 assert.equal(g.phase,'playing');assert.equal(robbyTile(g,8,5),'brick');assert.equal(g.objects.some(o=>o.kind==='bomb'),false);
 assert.equal(robbyHasPossibleRoute(g),false);
});

test('spatial titles and hints are unique and localized across the entire campaign',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=20;i<30;i++)assert.ok(c.bodies[i].length>100);
 }
 for(let i=20;i<30;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(l=>robbyCampaignCopy(l).bodies[i])).size,4);
});

test('walls enclose real rooms, not inaccessible moss pockets suggesting a missing passage',()=>{
 for(let level=20;level<30;level++){
  const rows=robbyMachinesRows(level),start=rows.join('').indexOf('R'),seen=new Set<number>(),queue=[start];
  // Relax gates, bricks and movable freight; check the authored wall plan only.
  for(let i=0;i<queue.length;i++){
   const id=queue[i];if(seen.has(id))continue;seen.add(id);
   for(const next of [id-16,id+16,id-1,id+1])if(next>=0&&next<176&&rows[Math.floor(next/16)][next%16]!=='#')queue.push(next);
  }
  for(let id=0;id<176;id++)if(rows[Math.floor(id/16)][id%16]!=='#')assert.ok(seen.has(id),`isolated floor ${level+1}: ${id%16},${Math.floor(id/16)}`);
 }
});

test('the travelling crate cannot skip backfilling plate I by pushing straight through the occupied gate',()=>{
 const {inputs,parkedAt}=solve(27),g=newRobby(robbyLevelRows(27));assert.ok(parkedAt>0);
 for(const d of inputs.slice(0,parkedAt))stepRobby(g,d);
 // The tempting shortcut: push directly from the parking spot to plate II.
 stepRobby(g,'right');assert.ok(g.objects.some(o=>o.x===8&&o.y===5));assert.equal(robbyGateOpen(g,11,4),true);
 assert.equal(robbyGateOpen(g,12,4),false,'the final airlock also needs the backfilled first plate');
 for(const d of ['up','right','right','right','right','right'] as Direction[])stepRobby(g,d);
 assert.deepEqual(g.player,{x:11,y:4});assert.equal(g.phase,'playing','the shortcut stops before the exit room');
 assert.ok(g.objects.some(o=>o.x===2&&o.y===1),'the upper load is still waiting, not silently optional');
});

test('level 28 still detects a middle-corridor jam if the staged load is deliberately pushed down too early',()=>{
 const g=newRobby(robbyLevelRows(27)),inputs:(Direction|undefined)[]=[];
 const tick=(d?:Direction)=>{inputs.push(d);stepRobby(g,d);assert.equal(g.phase,'playing');};
 const go=(x:number,y:number)=>{
  for(let n=0;n<200;n++){
   if(g.player.x===x&&g.player.y===y)return;
   const queue=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const nx=p.x+dx,ny=p.y+dy,t=robbyTile(g,nx,ny);
     if(t==='wall'||t==='exit'||t==='fragile'&&(nx!==x||ny!==y)||t==='gate'&&!robbyGateOpen(g,nx,ny)||g.objects.some(o=>o.x===nx&&o.y===ny))continue;
     queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);tick(path[0]);assert.equal(robbyHasPossibleRoute(g),true,'preparation is still recoverable');
  }
  assert.fail('navigation stalled');
 };
 // Prepare the receiver, but push the lower crate only one cell instead of
 // delivering it to its temporary plate before releasing the upper crate.
 go(5,5);go(4,5);go(5,4);go(5,3);go(4,3);go(2,5);tick('right');
 assert.ok(g.objects.some(o=>o.x===4&&o.y===5));go(2,2);tick('right');
 for(let i=0;i<50;i++)tick();
 assert.ok(g.objects.some(o=>o.x===4&&o.y===3),'releasing the load alone no longer jams the lower corridor');
 assert.equal(robbyHasPossibleRoute(g),true);
 go(3,3);tick('right');for(let i=0;i<12;i++)tick();
 assert.deepEqual(g.objects.map(o=>[o.x,o.y]).sort(),[[4,5],[5,5]]);
 assert.equal(robbyHasPossibleRoute(g),false,'neither crate can be pushed apart or delivered to plate II');
 const before=robbySnapshot(g);for(let i=0;i<20;i++)tick();assert.equal(robbyHasPossibleRoute(g),false,'waiting cannot clear a permanent jam');
 const replay=newRobby(robbyLevelRows(27));for(const d of inputs)stepRobby(replay,d);assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 assert.deepEqual(before.objects.map(o=>[o.x,o.y]),g.objects.map(o=>[o.x,o.y]));
});
