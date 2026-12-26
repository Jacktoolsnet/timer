import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction,type RobbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyBalanceRows} from '../src/lib/robby-balance-levels.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';

/** Optimistic walking proof: cargo and uncleared moss never conceal a bypass.
 * With a channel supplied, only that channel is closed and ALL others are open;
 * otherwise use the actual gate states of a real-input replay snapshot. */
function walkingArea(g:RobbySnapshot,closedChannel?:number){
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
function solve(level:number,delay=0,slow=false,flowers=false,stopBeforeExit=false,releaseMowerEarly=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 const safeSupports=new Set(({40:['5,5'],41:['5,5'],44:[],42:['5,8'],45:['7,5'],46:['12,4','12,5'],47:['6,4','7,5','9,6','13,6'],48:['6,5','11,4'],49:['4,9','6,7']} as Record<number,string[]>)[level]??[]);
 const rollingEdges=new Set(({41:['3,7'],42:['13,7'],45:['13,7'],47:['13,7'],48:['13,7'],49:['14,2']} as Record<number,string[]>)[level]??[]);
 let cargoWarps=0,robotWarps=0,blasts=0;const deliveries=new Set<number>();
 const freightTrips:{id:number;from:{x:number;y:number};to:{x:number;y:number}}[]=[];
 const stages=new Map<string,RobbySnapshot>(),mark=(name:string)=>stages.set(name,robbySnapshot(g));
 const assigned=new Map<string,number>();let reassigned=0;
 const plates=g.circuits!.flatMap(c=>c.plates);
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);freightTrips.push({id:w.entity,from:{...w.from},to:{...w.to}});}}
  blasts+=g.events.filter(e=>e.kind==='explode').length;
  for(const p of plates){const key=p.x+','+p.y,o=g.objects.find(o=>o.x===p.x&&o.y===p.y);
   if(assigned.has(key)&&assigned.get(key)!==o?.id){reassigned++;assigned.delete(key);}
   if(o&&!assigned.has(key))assigned.set(key,o.id);
  }
  assert.notEqual(g.phase,'lost',`crushed in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects})}`);
  assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects,b:g.blasts,rows:g.tiles.map((t,i)=>t==='brick'?[i%16,Math.floor(i/16)]:null).filter(Boolean)})}`);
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
     if(!target&&rollingEdges.has(nx+','+ny)||safeSupports.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&f.collectedAt===undefined&&f.removedAt===undefined))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||g.mowers?.some(m=>m.x===nx&&m.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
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
 case 40:
  shaft(5,4,2);go(4,2);go(2,2);push('right',2);
  mark('resident-blocks-dock');shaft(11,5,3);go(9,3);push('right');mark('dock-cleared'); // resident crate clears A and opens the service door
  go(10,3);shaft(9,5,3);release(6,2,'right',true);go(11,3);push('left');
  mark('before-return-blast');release(10,7,'right',true);mark('after-return-blast');assert.equal(robbyTile(g,4,6),'empty');assert.equal(robbyTile(g,3,7),'empty');
  go(3,8);go(1,8);push('right');
  shaft(14,4,3);release(14,2,'up');break;
 case 41:
  go(9,4);go(9,3);go(7,3);push('right');
  go(1,4);assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[true,false],active:1,required:2,powered:false});
  assert.equal(robbyGateOpen(g,3,5),false,'Robby alone presses only the first of two inputs');
  shaft(1,4,2);go(3,2);push('left');
  assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[true,false],active:1,required:2,powered:false});
  go(8,7);assert.equal(robbyCircuitInputs(g,1).powered,true,'one crate and Robby supply both inputs');
  assert.ok([[3,5],[11,3]].every(([x,y])=>robbyGateOpen(g,x,y)));
  go(8,6);assert.equal(robbyCircuitInputs(g,1).powered,false,'leaving the second plate closes both gates again');
  shaft(8,7,4);go(5,4);go(5,3);release(5,2,'right',true);go(4,4);push('right',3);
  assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[true,true],active:2,required:2,powered:true});
  assert.ok(g.circuits!.find(c=>c.channel===1)!.plates.every(p=>g.objects.some(o=>o.kind==='crate'&&o.x===p.x&&o.y===p.y)));
  mark('III-still-locked');shaft(3,9,8);release(3,7,'right');mark('III-service-open');
  go(10,7);go(11,7);go(13,7);push('left',2);break;
 case 42:
  mark('shaft-occupied');go(6,7);go(4,7);push('right');mark('shaft-cleared');safeSupports.delete('5,8');
  shaft(5,9,7);go(4,7);go(2,7);push('right',2);
  go(6,2);go(6,1);go(7,1);go(9,1);push('left',2);
  go(10,4);go(3,3);release(3,2,'left',true);assert.equal(robbyTile(g,11,4),'empty');
  shaft(12,5,2);go(12,1);go(14,2);push('left');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'right');break;
 case 43:
  // Prepare both branches while empty, leave every assigned weight in place.
  go(1,5);go(2,5);shaft(11,6,3);go(2,8);go(4,8);push('left');
  go(12,8);go(13,8);go(10,8);push('right',2);
  release(5,2,'right',true);mark('first-on-shared-dock');go(3,5);push('left');mark('first-unloaded');
  release(7,2,'right',true);assert.ok(g.objects.some(o=>o.x===2&&o.y===5));
  assert.equal(robbyBeltDirection(g,7,3),-1);assert.equal(cargoWarps,2);mark('second-on-shared-dock');
  go(7,9);go(6,9);assert.equal(robbyBeltDirection(g,7,3),1);release(9,2,'left',true);break;
 case 44:
  if(flowers){wait(28);go(2,6);go(12,5);}
  shaft(4,6,4);go(2,4);push('right');
  shaft(14,4,2);go(13,2);go(11,2);push('right',2);
  go(4,8);go(2,8);push('right');
  mark('bridge-not-built');go(11,5);release(10,5,'left');mark('bridge-built'); // first build the load-bearing bridge on III
  go(9,5);go(7,5);push('right',3); // the sphere crosses above that crate to the third I input
  go(7,3);break;
 case 45:
  shaft(5,4,2);go(4,2);go(2,2);push('right',2);
  go(6,3);shaft(7,4,3);release(6,2,'left',true);go(5,3);push('right');
  mark('I-supplied');shaft(5,9,7);go(7,7);push('left');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'right');
  mark('III-unloading-open');shaft(14,4,2);go(13,2);go(11,2);push('right',2);
  go(10,3);go(10,2);shaft(9,4,2);
  // A low crate must first travel upwards; it never replaces another plate's cargo.
  go(4,8);go(3,8);go(1,8);push('right',2);
  go(11,3);push('left');break;
 case 46:
  go(6,4);push('left',2);mark('blast-zone-cleared'); // save the exposed crate and clear the first I delivery's path
  shaft(12,3,1);go(11,1);go(9,1);push('right',2);
  shaft(4,4,2);go(6,2);push('left');
  go(6,4);go(3,3);release(3,2,'left',true);assert.equal(robbyTile(g,6,5),'empty'); // bomb arrives above the cracked divider
  go(9,4);go(7,4);push('right');
  go(4,8);go(2,8);release(2,7,'right',true);
  shaft(9,9,7);go(8,7);go(6,7);push('right',2);break;

 case 47:
  go(7,3);push('left');mark('overhead-cleared');safeSupports.delete('6,4');
  if(!releaseMowerEarly){go(3,7);go(5,7);push('left',2);}
  shaft(9,5,4);go(7,4);go(7,3);release(7,2,'left',true);go(6,4);push('right',2);
  go(6,8);go(7,8);go(9,8);push('left',2);
  if(releaseMowerEarly){
   for(let n=0;n<1400&&g.mowers![0].x<3;n++)wait(1);
   assert.ok(g.mowers![0].x>=3,`mower release: ${JSON.stringify({m:g.mowers,c:g.circuits,o:g.objects})}`);
   return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,go,safeSupports,freightTrips,reassigned,stages};
  }
  shaft(13,5,2);go(11,2);push('right');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'right');break;
 case 48:
  // First A -> right: power I and reach the safe release side of the return load.
  shaft(4,6,3);go(10,4);go(10,5);go(10,3);go(3,3);release(3,2,'right',true);
  go(12,3);push('left');safeSupports.delete('11,4');go(11,4);
  // Supply the adjacent III job before the return crate occupies its pushing position.
  shaft(6,9,6);go(4,6);push('right');
  shaft(9,6,2);go(7,2);push('right');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'right');
  mark('III-cargo-crossing-open');
  // III reopens the loaded crossing; its II delivery must precede the return crate.
  go(8,5);go(8,4);go(5,4);push('right',2);mark('crossing-delivered');
  go(12,2);release(11,2,'right',true);go(2,3);push('right');break;
 case 49:
  go(10,3);go(7,2);release(6,2,'right',true);assert.equal(robbyTile(g,11,3),'empty');
  shaft(9,5,3);shaft(12,5,3);
  release(4,2,'left',true);go(11,3);push('left');
  release(2,2,'left',true);go(9,3);push('right',2);
  go(13,8);go(14,7);go(5,6);push('right');mark('B-waits-above-gate');safeSupports.delete('6,7');
  shaft(4,8,6);go(3,6);go(1,6);push('right',2);
  shaft(7,9,7);go(6,7);go(4,7);push('right',2);
  mark('B-released-by-II');shaft(14,4,2);go(12,2);push('right');break;

 }
 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${level+1} at ${gate.x},${gate.y}: ${JSON.stringify(g.objects)}`);
 wait(100);
 if(stopBeforeExit)return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,go,safeSupports,freightTrips,reassigned,stages};
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,flowers?1000:800);
 assert.equal(g.objects.length,level>=45?6:5);
 assert.ok(g.objects.every(o=>g.circuits?.some(c=>c.plates.some(p=>o.x===p.x&&o.y===p.y))),'every surviving weight has a real job');
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,go,safeSupports,freightTrips,reassigned,stages};
}
for(let level=40;level<50;level++){
 test(`balance workshop ${level+1}: complete real-input solution without false dead ends`,()=>{solve(level);});
 test(`balance workshop ${level+1}: slow preparation and long pauses remain safe`,()=>{solve(level,1000,true);});
 test(`balance workshop ${level+1}: all conveyor starting phases`,()=>{for(const delay of [1,2,25])solve(level,delay);});
}

test('chapter five has ten authored, moss-covered boards and continues beyond the four-weight finale',()=>{
 assert.throws(()=>robbyBalanceRows(39));assert.throws(()=>robbyBalanceRows(50));assert.throws(()=>robbyBalanceRows(40.5));
 const layouts=[];
 for(let level=40;level<50;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);layouts.push(rows.join('\n'));
  assert.deepEqual(rows,robbyBalanceRows(level));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.objects.filter(o=>o.kind!=='bomb').length,level<45?5:6);
  assert.equal(g.objects.filter(o=>o.kind==='bomb').length,[40,42,46,49].includes(level)?1:0);
  assert.equal(g.portals?.length,[40,49].includes(level)?2:level===41?0:1);assert.equal(robbyHasPossibleRoute(g),true);
  assert.equal(g.mowers?.length,[44,47].includes(level)?1:0);assert.equal(g.magnets?.length,0);assert.equal(g.barriers?.length,0);
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]==='empty'){
   const x=id%16,y=Math.floor(id/16);assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y)||g.mowers?.some(m=>m.x===x&&m.y===y),'ordinary floors start covered with moss');
  }
  for(const c of g.circuits??[]){
   if(c.switches?.length){assert.equal(c.gates.length,0);assert.equal(c.plates.length,0,'routing switches must not bypass freight');}
   for(const p of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,p.x+dx,p.y+dy)!=='wall').length>=2,`walled-in gate ${level+1} at ${p.x},${p.y}`);
  }
  const area=walkingArea(g,0); // all gates open, still respect solid walls and blast partitions
  const noBricks=robbySnapshot(g);noBricks.tiles=noBricks.tiles.map(t=>t==='brick'?'empty':t);
  const all=walkingArea(noBricks,0);
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]!=='wall')assert.ok(all.has(id),`isolated floor ${level+1} at ${id%16},${Math.floor(id/16)}`);
  assert.ok(area.size>0);
 }
 assert.equal(new Set(layouts).size,10);
});

test('each exit channel is a real cut, even with other locks open and cargo ignored',()=>{
 for(let i=40;i<50;i++){
  const g=newRobby(robbyLevelRows(i)),exit=g.tiles.indexOf('exit');
  // Blasted partitions are already open: a required exit lock must still matter afterwards.
  g.tiles=g.tiles.map(t=>t==='brick'?'empty':t);
  for(const c of g.circuits??[])if(c.gates.length)assert.equal(walkingArea(g,c.channel).has(exit),false,`bypass of channel ${c.channel} in ${i+1}`);
  assert.equal(walkingArea(g,0).has(exit),true);
 }
});

test('balance architecture changes between levels rather than mirroring a common cargo template',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+40));
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++)for(const mx of [false,true])for(const my of [false,true]){
  let different=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))different++;
  assert.ok(different>=24,`wall plans ${i+41}/${j+41} too similar (${different}); structural guard, not a difficulty score`);
 }
});

test('partition bombs block all access when omitted',()=>{
 for(const i of [40,42,46]){const g=newRobby(robbyLevelRows(i));g.objects=g.objects.filter(o=>o.kind!=='bomb');assert.equal(robbyHasPossibleRoute(g),false,`optional bomb in ${i+1}`);}
});

test('every delivered weight is necessary at the exit, not merely a decorative side job',()=>{
 for(let i=40;i<50;i++){
  const {g}=solve(i);g.phase='playing';g.player=newRobby(robbyLevelRows(i)).player;
  for(const o of g.objects){
   const copy=robbySnapshot(g);copy.objects=copy.objects.filter(w=>w.id!==o.id);
   const c=g.circuits!.find(c=>c.plates.some(p=>p.x===o.x&&p.y===o.y))!;
   assert.ok(c.gates.some(gate=>!robbyGateOpen(copy,gate.x,gate.y)));
   assert.equal(walkingArea(copy).has(copy.tiles.indexOf('exit')),false,`unnecessary final weight in ${i+1}`);
  }
 }
});

test('the load-bearing courtyard keeps its optional flower route and an untimed five-weight solution',()=>{
 const {g}=solve(44,0,false,true);assert.equal(g.flowers?.filter(f=>f.collectedAt!==undefined).length,2);
 solve(44,1000,true);
});

test('balance titles, explanations and preview mappings are localized without missing assets',async()=>{
 const {robbyPreviewIndex}=await import('../src/lib/robby-campaign-copy.ts');
 const {existsSync}=await import('node:fs');
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=40;i<50;i++){assert.ok(c.bodies[i].length>140);assert.ok(existsSync(new URL(`../public/images/robby-levels/level-${String(robbyPreviewIndex(i)+1).padStart(2,'0')}.webp`,import.meta.url)));}
 }
 for(let i=40;i<50;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).bodies[i])).size,4);
});


test('workshop 41: digging the soft foundation loses the delivered weight and is detected without a death',()=>{
 const {g,go,safeSupports}=solve(40,0,false,false,true);
 safeSupports.delete('5,5');go(4,5);go(5,5,false);
 stepRobby(g,'left');
 for(let i=0;i<30;i++)stepRobby(g);
 assert.equal(g.phase,'playing');assert.ok(g.objects.some(o=>o.x===5&&o.y===5));assert.equal(robbyHasPossibleRoute(g),false);
});

test('staging ledges survive their upper releases; the shared final address carries three different loads',()=>{
 for(const [level,x,y] of [[41,5,5],[47,7,5]]){
  const {g}=solve(level);assert.equal(robbyTile(g,x,y),'fragile');assert.equal(g.floors?.find(f=>f.x===x&&f.y===y)?.breakAt,undefined);
 }
 const {cargoWarps,deliveries,blasts,freightTrips}=solve(49);assert.equal(cargoWarps,4);assert.equal(deliveries.size,4);assert.equal(blasts,1);
 assert.equal(freightTrips.filter(t=>t.from.x===7&&t.from.y===3).length,3);assert.equal(freightTrips.filter(t=>t.from.x===7&&t.from.y===6).length,1);
});

test('the final freight cannot finish its remaining receiver through an unblasted cargo partition',()=>{
 const {g}=solve(49),copy=robbySnapshot(g);
 // Counterfactual of the prepared work site, NOT a solution shortcut: keep the
 // other four deliveries, put the last load back on the dock, restore its wall.
 copy.phase='playing';copy.player=newRobby(robbyLevelRows(49)).player;
 const freight=copy.objects.find(o=>o.x===12&&o.y===5)!;freight.x=10;freight.y=3;freight.moving=false;delete freight.portalLock;
 copy.tiles[3*16+11]='brick';assert.equal(robbyHasPossibleRoute(copy),false);
 copy.tiles[3*16+11]='empty';assert.equal(robbyHasPossibleRoute(copy),true);
});


test('workshop 42: both I inputs give independent feedback for Robby, a crate, and the complete two-crate supply',()=>{
 const {inputs}=solve(41),g=newRobby(robbyLevelRows(41)),seen=new Set<string>();
 for(const d of inputs){
  stepRobby(g,d);const view=robbyCircuitInputs(g,1),plates=g.circuits!.find(c=>c.channel===1)!.plates;
  const crates=plates.filter(p=>g.objects.some(o=>o.kind==='crate'&&o.x===p.x&&o.y===p.y)).length;
  if(view.active===1&&crates===0)seen.add('Robby alone');
  if(view.active===1&&crates===1)seen.add('one crate');
  if(view.active===2&&crates===1)seen.add('crate plus Robby');
  if(view.active===2&&crates===2)seen.add('two crates');
  assert.equal(view.powered,view.active===2);
  // Neither gate is held by an occupant on this replay, so physical and power states agree.
  for(const p of g.circuits!.find(c=>c.channel===1)!.gates)if(g.player.x!==p.x||g.player.y!==p.y)assert.equal(robbyGateOpen(g,p.x,p.y),view.powered);
 }
 assert.deepEqual(seen,new Set(['Robby alone','one crate','crate plus Robby','two crates']));
});


test('44 unloads its first I receiver before the second left delivery and the final right delivery',()=>{
 const {g,freightTrips,reassigned,stages}=solve(43);
 assert.equal(reassigned,1);
 assert.ok(stages.get('first-on-shared-dock')!.objects.some(o=>o.x===2&&o.y===5));
 assert.ok(stages.get('first-unloaded')!.objects.some(o=>o.x===1&&o.y===5));
 assert.ok(stages.get('second-on-shared-dock')!.objects.some(o=>o.x===2&&o.y===5));assert.equal(freightTrips.length,2);
 assert.deepEqual(freightTrips[0].from,{x:3,y:3});assert.deepEqual(freightTrips[0].to,{x:2,y:4});
 assert.ok(g.circuits!.find(c=>c.channel===3)!.latched);
 assert.deepEqual(g.circuits!.filter(c=>c.plates.length).map(c=>c.plates.length),[3,2]);
});

test('46 raises a floor-level crate through A; no stacking or weight substitution is needed',()=>{
 const {g,freightTrips,reassigned}=solve(45);
 assert.equal(reassigned,0);assert.equal(freightTrips.length,1);
 assert.deepEqual(freightTrips[0].from,{x:4,y:8});assert.deepEqual(freightTrips[0].to,{x:10,y:1});
 const freight=g.objects.find(o=>o.id===freightTrips[0].id)!;assert.deepEqual([freight.x,freight.y],[9,4]);
});

test('49 sends different loads through A in opposing directions while I stays supplied',()=>{
 const {g,freightTrips,reassigned}=solve(48);
 assert.equal(reassigned,0);assert.equal(freightTrips.length,2);assert.notEqual(freightTrips[0].id,freightTrips[1].id);
 assert.deepEqual(freightTrips.map(t=>[t.from,t.to]),[[{x:3,y:3},{x:11,y:3}],[{x:11,y:3},{x:3,y:3}]]);
 assert.ok(g.objects.some(o=>o.id===freightTrips[0].id&&o.x===10&&o.y===5));
 assert.ok(g.objects.some(o=>o.id===freightTrips[1].id&&o.x===4&&o.y===6));
});

test('49 detects the mutual jam if the return load occupies the lower pushing position too early',()=>{
 const {g}=solve(48),copy=robbySnapshot(g);
 // Negative prepared-site counterfactual, never used to prove a winning route:
 // return freight already occupies II, but the adjacent III job was left undone.
 copy.phase='playing';copy.player={x:6,y:6};
 const undone=copy.objects.find(o=>o.x===6&&o.y===9)!;undone.x=5;undone.y=6;undone.moving=false;
 assert.equal(robbyHasPossibleRoute(copy),false);
});


test('45: the introductory helper mows its garden but never crosses A or reaches a cargo foundation',()=>{
 const g=newRobby(robbyLevelRows(44));let cut=0;
 for(let tick=0;tick<2000;tick++){
  stepRobby(g);cut+=g.events.filter(e=>e.kind==='mow').length;
  const mower=g.mowers![0];assert.equal(mower.y,3);assert.ok(mower.x>=8&&mower.x<=9);
  assert.equal(robbyHasPossibleRoute(g),true);
 }
 assert.ok(cut>=1);assert.equal(robbyTile(g,9,3),'empty');
 assert.equal(g.hearts,0);assert.equal(g.objects.length,5);assert.equal(g.warps?.length,0);
});

test('48: supply I before II and the same crate secures both its circuit and the mower pen indefinitely',()=>{
 const {g}=solve(47,1000,true,false,true);const visited=new Set<string>();
 assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===2&&o.y===7));
 assert.equal(robbyGateOpen(g,1,6),true,'II has opened the pen door, not the crate plug');
 for(let tick=0;tick<2000;tick++){
  stepRobby(g);const m=g.mowers![0];visited.add(m.x+','+m.y);
  assert.equal(m.x,1);assert.ok(m.y>=5&&m.y<=7);
  assert.equal(robbyTile(g,9,6),'moss');assert.equal(robbyTile(g,13,6),'moss');
  assert.equal(robbyHasPossibleRoute(g),true);
 }
 assert.ok(visited.has('1,7'));assert.equal(g.objects.length,6);
});

test('48: the opposite real-input order actually releases the helper; the pen is not decorative',()=>{
 for(const delay of [0,1,2,25,1000]){
  const {g}=solve(47,delay,false,false,false,true);
  assert.ok(g.mowers![0].x>=3);assert.ok(g.objects.some(o=>o.x===4&&o.y===7));
  assert.equal(robbyGateOpen(g,1,6),true);assert.equal(g.phase,'playing');
 }
});


// Dependency regressions, not a numerical "difficulty score": the new work
// must alter another delivery's access, support or receiving space.
test('41 starts beyond 40: five weights, an occupied A dock and a necessary remote return blast',()=>{
 const prior=newRobby(robbyLevelRows(39)),initial=newRobby(robbyLevelRows(40));
 assert.equal(prior.objects.filter(o=>o.kind!=='bomb').length,4);
 assert.equal(initial.objects.filter(o=>o.kind!=='bomb').length,5);
 assert.equal(initial.portals!.length,2);assert.equal(initial.objects.filter(o=>o.kind==='bomb').length,1);
 const {stages,freightTrips,g}=solve(40),resident=stages.get('resident-blocks-dock')!,cleared=stages.get('dock-cleared')!;
 assert.ok(resident.objects.some(o=>o.x===10&&o.y===3));assert.equal(robbyGateOpen(resident,8,3),false);
 assert.ok(cleared.objects.some(o=>o.x===11&&o.y===5));assert.equal(robbyGateOpen(cleared,8,3),true);
 assert.equal(walkingArea(stages.get('before-return-blast')!).has(7*16+1),false);
 assert.equal(walkingArea(stages.get('after-return-blast')!).has(7*16+1),true);
 assert.equal(freightTrips.length,2);assert.equal(robbyTile(g,5,5),'moss');
});

test('42: completing I alone cannot reach II; both III weights unlock the work routes',()=>{
 const {stages}=solve(41),before=stages.get('III-still-locked')!,after=stages.get('III-service-open')!;
 assert.equal(robbyCircuitInputs(before,1).powered,true);assert.equal(robbyCircuitInputs(before,3).active,1);
 for(const [x,y] of [[9,7],[10,5]]){assert.equal(robbyGateOpen(before,x,y),false);assert.equal(robbyGateOpen(after,x,y),true);}
 assert.equal(walkingArea(before).has(7*16+12),false);assert.equal(walkingArea(after).has(7*16+12),true);
});

test('43 and 47: clearance cargo is rescued before another delivery can use its work site',()=>{
 const a=solve(42).stages,b=solve(46).stages;
 assert.ok(a.get('shaft-occupied')!.objects.some(o=>o.x===5&&o.y===7));
 assert.ok(a.get('shaft-cleared')!.objects.some(o=>o.x===6&&o.y===7));
 assert.equal(a.get('shaft-cleared')!.objects.some(o=>o.x===5&&o.y===7),false);
 const rescued=b.get('blast-zone-cleared')!;assert.ok(rescued.objects.some(o=>o.x===3&&o.y===4));
 assert.equal(rescued.objects.some(o=>o.x===5&&o.y===4),false);
});

test('45: the III delivery forms the actual support needed to carry the sphere to its I receiver',()=>{
 const {stages,g}=solve(44),before=stages.get('bridge-not-built')!,bridge=stages.get('bridge-built')!;
 assert.equal(before.objects.some(o=>o.x===10&&o.y===6),false);
 assert.ok(bridge.objects.some(o=>o.kind==='crate'&&o.x===10&&o.y===6));
 assert.ok(bridge.objects.some(o=>o.kind==='rock'&&o.x===8&&o.y===5));
 assert.ok(g.objects.some(o=>o.kind==='rock'&&o.x===11&&o.y===5));
 assert.equal(robbyTile(g,10,7),'wall','the supporting crate cannot be lifted out from below');
});

test('46: I opens the lower jobs, III unlocks unloading, and only then can II finish',()=>{
 const {stages}=solve(45),first=stages.get('I-supplied')!,next=stages.get('III-unloading-open')!;
 assert.equal(robbyCircuitInputs(first,1).powered,true);assert.equal(robbyGateOpen(first,8,6),true);
 assert.equal(robbyGateOpen(first,11,3),false);assert.equal(walkingArea(first).has(2*16+14),false);
 assert.equal(robbyCircuitInputs(next,3).powered,true);assert.equal(robbyGateOpen(next,11,3),true);
 assert.equal(walkingArea(next).has(2*16+14),true);assert.equal(robbyCircuitInputs(next,2).powered,false);
});

test('49: all three III deliveries precede the loaded crossing, and the crossing precedes the A return',()=>{
 const {stages,freightTrips}=solve(48),before=stages.get('III-cargo-crossing-open')!,after=stages.get('crossing-delivered')!;
 assert.equal(robbyCircuitInputs(before,3).active,3);assert.equal(robbyGateOpen(before,7,4),true);
 assert.ok(before.objects.some(o=>o.x===6&&o.y===4));assert.ok(after.objects.some(o=>o.x===8&&o.y===5));
 assert.equal(robbyCircuitInputs(after,2).active,1);assert.equal(after.objects.some(o=>o.x===4&&o.y===6),false);
 assert.equal(freightTrips.length,2);
});

test('50: B clears the lower work route but its freight waits until both II deliveries open the gravity gate',()=>{
 const {stages}=solve(49),waiting=stages.get('B-waits-above-gate')!,released=stages.get('B-released-by-II')!;
 assert.equal(waiting.objects.some(o=>o.x===6&&o.y===6),false);
 const cargo=waiting.objects.find(o=>o.x===13&&o.y===6)!;assert.ok(cargo);
 assert.equal(robbyGateOpen(waiting,13,7),false);assert.equal(robbyCircuitInputs(waiting,2).powered,false);
 assert.equal(robbyGateOpen(released,13,7),true);assert.equal(robbyCircuitInputs(released,2).active,2);
 assert.ok(released.objects.some(o=>o.id===cargo.id&&o.x===13&&o.y===8));
});
