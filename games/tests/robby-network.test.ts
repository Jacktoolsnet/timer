import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyNetworkRows} from '../src/lib/robby-network-levels.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';
import {robbyTapWalk,robbyContinueWalk} from '../src/lib/robby-tap.ts';

/** Optimistic walking proof: cargo and uncleared moss never conceal a bypass.
 * With a channel supplied, only that channel is closed and ALL others are open;
 * otherwise use the actual gate states of a real-input replay snapshot. */
function walkingArea(g:ReturnType<typeof newRobby>,closedChannel?:number){
 const seen=new Set<number>(),queue=[{...g.player}];
 for(let i=0;i<queue.length;i++){
  const {x,y}=queue[i],id=y*g.width+x,tile=robbyTile(g,x,y);
  if(seen.has(id)||['wall','brick','magnet'].includes(tile))continue;
  if(tile==='gate'&&(closedChannel===undefined?!robbyGateOpen(g,x,y):g.circuits?.some(c=>c.channel===closedChannel&&c.gates.some(p=>p.x===x&&p.y===y))))continue;
  seen.add(id);for(const [dx,dy] of Object.values(ROBBY_DELTAS))queue.push({x:x+dx,y:y+dy});
  const target=robbyTransportTarget(g,x,y);if(target)queue.push(target);
 }
 return seen;
}

/** Human-executable plans. No object/terrain edits and no raising weights by
 * repeated upward pushes. Go merely chooses ordinary cardinal walking inputs. */
function solve(level:number,delay=0,slow=false,flowers=false,earlyFreight=false){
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
     if(['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&f.collectedAt===undefined&&f.removedAt===undefined))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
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
  if(flowers){wait(28);go(4,8);go(10,8);}
  shaft(5,8,6);go(4,6);go(2,6);push('right',2);
  go(12,6);go(13,6);go(10,6);push('right',2);
  go(7,3);go(7,2);release(7,1,'left');
  go(7,5); // The quiet inner garden still requires the single portal pair.
  break;
 case 35:
  if(earlyFreight){
   // Send both loads before inspecting the moss-covered receiver. The first
   // blocks its arrival and the second waits at the source, but the independent
   // service passage lets Robby prepare the shaft from below without a restart.
   go(6,7);go(6,6);release(3,2,'left',true);release(5,2,'right',true);
   assert.equal(cargoWarps,1);assert.equal(robotWarps,0);
   assert.ok(g.objects.some(o=>o.x===9&&o.y===1));assert.ok(g.objects.some(o=>o.x===2&&o.y===3));
   assert.equal(robbyTile(g,9,2),'moss');assert.equal(robbyTile(g,9,3),'moss');
   wait(100);go(9,3);release(9,2,'right'); // bottom-up clearing, with the normal escape tick
   assert.equal(cargoWarps,2);assert.ok(g.objects.some(o=>o.x===9&&o.y===3));assert.ok(g.objects.some(o=>o.x===9&&o.y===2));
   assert.ok(!g.objects.some(o=>o.x===9&&o.y===1),'both loads wait BELOW the arrival, never on it');
   shaft(8,5,2);shaft(10,6,3);
   go(10,2);push('left');assert.ok(g.objects.some(o=>o.x===8&&o.y===5),'clear the upper load first');
   go(8,3);push('right');assert.ok(g.objects.some(o=>o.x===10&&o.y===6));
   assert.equal(robbyGateOpen(g,12,7),true,'both freight plates supply I before the final delivery');
   assert.equal(walkingArea(g).has(g.tiles.indexOf('exit')),false,'with I open, the unopened III gate must still block the exit');
   go(10,8);go(11,8);go(8,8);push('right',2);break;
  }
  go(9,3);shaft(8,5,3);shaft(10,6,3);
  go(10,8);go(11,8);go(8,8);push('right',2);assert.equal(robbyGateOpen(g,13,7),true);
  go(6,7);go(6,6);assert.equal(robbyGateOpen(g,12,7),false,'the routing switch never bypasses the freight plates');
  release(3,2,'left',true);assert.ok(g.objects.some(o=>o.x===9&&o.y===3),'first freight waits on its supported portal dock');
  go(10,3);push('left');assert.ok(g.objects.some(o=>o.x===8&&o.y===5));
  assert.equal(robbyGateOpen(g,12,7),false,'one of the two I receivers is not enough');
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

test('workshop 36: early loads on the moss-covered receiver remain recoverable through the service passage',()=>{
 solve(35,0,false,false,true);solve(35,1000,true,false,true);
});

test('workshop 36: both receiver cells and the independent passage start with moss; freight still requires A',()=>{
 const g=newRobby(robbyLevelRows(35));
 for(const [x,y] of [[9,2],[9,3],[7,8]])assert.equal(robbyTile(g,x,y),'moss');
 assert.equal(robbyGateOpen(g,13,7),false,'the local crate still has to power the exit gate');
 g.portals=[];assert.equal(robbyHasPossibleRoute(g),false,'the low service passage cannot deliver cargo to the upper plates');
});

test('workshop 36: neither exit circuit can be bypassed, even with every other gate open',()=>{
 const g=newRobby(robbyLevelRows(35)),exit=g.tiles.indexOf('exit');
 for(const channel of [1,3]){
  const reachable=walkingArea(g,channel);
  assert.equal(reachable.has(exit),false,`closed circuit ${channel} must separate the exit, not just decorate a side path`);
  for(const [x,y] of [[7,8],[9,1],[9,2],[9,3]])assert.ok(reachable.has(y*g.width+x),'the exit lock must never block receiver maintenance');
 }
 assert.equal(walkingArea(g,0).has(exit),true,'both circuits open must allow completion');
});

test('workshop 36: straight taps can safely clear the loaded moss shaft and restore both portal directions',()=>{
 const g=newRobby(robbyLevelRows(35));
 const tick=(d?:Direction)=>{stepRobby(g,d);assert.equal(g.phase,'playing');assert.equal(robbyHasPossibleRoute(g),true);};
 const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
 const tap=(x:number,y:number,arrival={x,y})=>{
  let walk=robbyTapWalk(g.player,{x,y});
  for(let i=0;walk&&i<100;i++){const before={...g.player};tick(walk.direction);walk=robbyContinueWalk(walk,before,g.player,g);}
  assert.deepEqual(g.player,arrival);
 };
 for(const [x,y] of [[6,9],[6,7],[6,2],[2,2]])tap(x,y);wait(50);
 assert.ok(g.objects.some(o=>o.x===9&&o.y===1));assert.equal(robbyTile(g,9,2),'moss');assert.equal(robbyTile(g,9,3),'moss');
 for(const [x,y] of [[6,2],[6,6],[5,6],[5,8],[8,8],[8,7],[9,7],[9,5],[10,5],[10,3],[9,3],[10,3],[10,2],[8,2]])tap(x,y);
 wait(10);for(const y of [2,3])assert.ok(g.objects.some(o=>o.x===9&&o.y===y));
 assert.equal(robbyTile(g,9,2),'empty');assert.equal(robbyTile(g,9,3),'empty');
 tap(8,1);tap(9,1,{x:2,y:3});tap(2,2);tap(2,3,{x:9,y:1});
 assert.equal(g.objects.length,3);assert.equal(robbyGateOpen(g,13,7),false);
});

test('workshop 32: dispatching before inspecting A blocks its only arrival and is a dead end',()=>{
 const g=newRobby(robbyLevelRows(31));
 const tick=(d?:Direction)=>{stepRobby(g,d);assert.equal(g.phase,'playing','the mistake is a blocked route, not a death');};
 // Real walking inputs only: visit the fragile support without ever preparing
 // the remote shaft, then escape sideways before the crate falls.
 for(let i=0;i<7;i++){assert.equal(robbyHasPossibleRoute(g),true);tick('up');}
 tick('right');tick('left');
 for(let i=0;i<30;i++){
  const delivered=g.objects.some(o=>o.kind==='crate'&&o.x===12&&o.y===2);
  assert.equal(robbyHasPossibleRoute(g),!delivered,`arrival access at tick ${g.tick}`);
  tick();
 }
 assert.deepEqual(g.player,{x:2,y:2});
 assert.equal(robbyTile(g,12,3),'moss');assert.equal(robbyGateOpen(g,5,8),false);
 assert.deepEqual(g.objects[0].portalLock,{x:12,y:2});
 // Waiting cannot free the pad, and entering the source never remote-pushes
 // its occupant. The checker must not invent either of these escape routes.
 for(let i=0;i<100;i++){assert.equal(robbyHasPossibleRoute(g),false);tick();}
 tick('down');tick('right');assert.deepEqual(g.player,{x:3,y:3});
 assert.equal(robbyHasPossibleRoute(g),false);
});

test('network boards are separate authored layouts and reject invalid indices',()=>{
 assert.equal(new Set(Array.from({length:10},(_,i)=>robbyNetworkRows(i+30).join('\n'))).size,10);
 assert.throws(()=>robbyNetworkRows(29));assert.throws(()=>robbyNetworkRows(40));assert.throws(()=>robbyNetworkRows(30.5));
});

test('chapter four retains the level-30 freight baseline and introduces only a single portal pair',()=>{
 for(let i=30;i<40;i++){
  const g=newRobby(robbyLevelRows(i));assert.deepEqual(robbyLevelRows(i),robbyNetworkRows(i));
  assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.objects.filter(o=>o.kind!=='bomb').length,i===39?4:3);
  assert.equal(g.objects.filter(o=>o.kind==='bomb').length,[37,39].includes(i)?1:0);
  assert.equal(g.portals?.length,1);assert.equal(g.portals?.[0].channel,1);assert.equal(g.portals?.[0].ends.length,2);
  assert.equal(g.mowers?.length,0);assert.equal(g.magnets?.length,0);assert.equal(g.barriers?.length,0);
  assert.equal(g.flowers?.length,i===34?2:0);assert.equal(robbyHasPossibleRoute(g),true);
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]==='empty'){
   const x=id%16,y=Math.floor(id/16);assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'ordinary floors start covered with moss');
  }
  for(const c of g.circuits??[]){
   if(c.switches?.length){assert.equal(c.gates.length,0);assert.equal(c.plates.length,0,'a routing lever cannot bypass a required delivery');}
   for(const p of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,p.x+dx,p.y+dy)!=='wall').length>=2,`decorative gate in ${i+1} at ${p.x},${p.y}`);
  }
 }
});

test('all relaxed floors connect through real passages or the authored portal, without enclosed moss pockets',()=>{
 for(let i=30;i<40;i++){
  const g=newRobby(robbyLevelRows(i)),queue=[g.player],seen=new Set<number>();
  for(let j=0;j<queue.length;j++){
   const p=queue[j],id=p.y*16+p.x;if(seen.has(id)||robbyTile(g,p.x,p.y)==='wall')continue;
   seen.add(id);for(const [dx,dy] of Object.values(ROBBY_DELTAS))queue.push({x:p.x+dx,y:p.y+dy});
   const to=robbyTransportTarget(g,p.x,p.y);if(to)queue.push(to);
  }
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]!=='wall')assert.ok(seen.has(id),`isolated floor in ${i+1} at ${id%16},${Math.floor(id/16)}`);
 }
});

test('network architecture changes genuinely between workshops, not just by mirroring a freight template',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+30));
 // Structural regression guard only; a wall-distance number is not a fun metric.
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++)for(const mx of [false,true])for(const my of [false,true]){
  let different=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))different++;
  assert.ok(different>=24,`workshops ${i+31}/${j+31} share too much of their wall plan (${different})`);
 }
});

test('inspection annexes require their portal instead of adding an optional decorative teleporter',()=>{
 for(const i of [30,34]){const g=newRobby(robbyLevelRows(i));g.portals=[];assert.equal(robbyHasPossibleRoute(g),false);}
});

test('both chapter-four bombs open necessary partitions rather than optional walls',()=>{
 for(const i of [37,39]){const g=newRobby(robbyLevelRows(i));g.objects=g.objects.filter(o=>o.kind!=='bomb');assert.equal(robbyHasPossibleRoute(g),false);}
});

test('every final weight remains necessary after all hearts have been collected',()=>{
 for(let i=30;i<40;i++){
  const {g}=solve(i);g.phase='playing';g.player=newRobby(robbyLevelRows(i)).player;
  for(const object of g.objects){
   const copy=robbySnapshot(g);copy.objects=copy.objects.filter(o=>o.id!==object.id);
   const c=g.circuits!.find(c=>c.plates.some(p=>p.x===object.x&&p.y===object.y))!;
   assert.ok(c.gates.some(gate=>!robbyGateOpen(copy,gate.x,gate.y)),`missing weight ${object.id} must close a real gate in ${i+1}`);
  }
  const empty=robbySnapshot(g);empty.objects=[];assert.equal(robbyHasPossibleRoute(empty),false);
 }
});

test('the shared address handles two distinct loads, while its routing lever never supplies an exit plate',()=>{
 const {g,deliveries}=solve(35);assert.equal(deliveries.size,2);
 assert.equal(g.circuits?.find(c=>c.channel===2)?.latched,true);
 assert.equal(g.circuits?.find(c=>c.channel===1)?.plates.length,2);
});

test('the quiet rotunda has a fully collectible optional flower route but no mandatory bonus timer',()=>{
 const {g}=solve(34,0,false,true);assert.equal(g.score,1000);assert.equal(g.flowers?.filter(f=>f.collectedAt!==undefined).length,2);
 solve(34,1000,true);
});

test('all network titles and hints are unique and localized in the campaign',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=30;i<40;i++)assert.ok(c.bodies[i].length>100);
 }
 for(let i=30;i<40;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(l=>robbyCampaignCopy(l).bodies[i])).size,4);
});
