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
function solve(level:number,delay=0,slow=false,flowers=false,earlyFreight=false,stopBeforeExit=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 const safeSupports=new Set(({40:['5,6','5,7'],41:['5,5'],44:[],46:['12,4','12,5'],47:['7,5','9,6','13,6'],48:['10,9'],49:['4,9']} as Record<number,string[]>)[level]??[]);
 const rollingEdges=new Set(({42:['13,7'],43:['4,8'],47:['13,7'],48:['13,6'],49:['14,2']} as Record<number,string[]>)[level]??[]);
 let cargoWarps=0,robotWarps=0,blasts=0;const deliveries=new Set<number>();
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);}}
  blasts+=g.events.filter(e=>e.kind==='explode').length;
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
     if(!target&&rollingEdges.has(nx+','+ny)||safeSupports.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&f.collectedAt===undefined&&f.removedAt===undefined))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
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
  shaft(5,5,2);go(4,2);go(2,2);push('right',2);
  go(10,3);shaft(9,5,3);release(6,2,'right',true);go(11,3);push('left');
  go(3,8);go(4,8);go(1,8);push('right',2);
  shaft(14,4,3);release(14,2,'up');break;
 case 41:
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
  go(10,7);go(11,7);go(13,7);push('left',2);
  shaft(3,9,8);release(3,7,'right');break;
 case 42:
  shaft(5,9,7);go(4,7);go(2,7);push('right',2);
  go(6,2);go(6,1);go(7,1);go(9,1);push('left',2);
  go(10,4);go(3,3);release(3,2,'left',true);assert.equal(robbyTile(g,11,4),'empty');
  shaft(12,5,2);go(12,1);go(14,2);push('left');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'up');break;
 case 43:
  shaft(5,6,2);go(4,6);go(2,3);release(2,2,'right',true);
  go(2,6);push('right',2);go(7,5);go(8,6);go(9,6);
  shaft(13,8,6);go(12,6);go(10,6);push('right',2);
  go(5,9);go(4,9);go(5,9);go(5,8);release(4,8,'right');
  go(4,6);push('right',2);tick('left');wait(12);tick('left');wait(12);
  go(3,2);push('right');go(6,6);push('right',2);break;
 case 44:
  if(flowers){wait(28);go(2,6);go(12,5);}
  shaft(4,6,4);go(2,4);push('right');
  shaft(14,4,2);go(13,2);go(11,2);push('right',2);
  go(4,8);go(2,8);push('right');
  go(10,6);go(10,5);go(9,5);go(7,5);push('right'); // roll/push towards the supported receiver
  go(7,3);break;
 case 45:
  if(earlyFreight){
   go(6,6);go(6,5);release(3,2,'left',true);release(5,2,'right',true);
   assert.equal(cargoWarps,1);assert.ok(g.objects.some(o=>o.x===9&&o.y===1));assert.ok(g.objects.some(o=>o.x===2&&o.y===3));
   go(9,3);release(9,2,'right');assert.equal(cargoWarps,2);
   shaft(8,5,2);shaft(10,4,2);go(10,2);push('left');go(8,3);push('right');
  }else{go(9,3);shaft(8,5,2);shaft(10,4,2);}
  shaft(4,8,6);go(3,6);go(1,6);push('right',2);
  shaft(14,4,2);go(13,2);go(11,2);push('right',2);
  go(9,8);go(10,8);go(7,8);push('right',2);
  if(!earlyFreight){go(6,6);go(6,5);release(3,2,'left',true);go(10,3);push('left');
  release(5,2,'right',true);go(8,3);push('right');}break;
 case 46:
  shaft(12,3,1);go(11,1);go(9,1);push('right',2);
  shaft(4,4,2);go(6,2);push('left');
  go(6,4);go(3,3);release(3,2,'left',true);assert.equal(robbyTile(g,6,5),'empty'); // bomb arrives above the cracked divider
  go(9,4);go(7,4);push('right');
  go(4,8);go(2,8);release(2,7,'right',true);
  shaft(9,9,7);go(8,7);go(6,7);push('right',2);break;

 case 47:
  go(2,7);go(4,7);push('left');
  shaft(9,5,4);go(7,4);go(7,3);release(7,2,'left',true);go(6,4);push('right',2);
  go(6,8);go(7,8);go(9,8);push('left',2);
  shaft(13,5,2);go(11,2);push('right');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'right');break;
 case 48:
  shaft(6,3,1);go(5,3);go(2,2);go(3,2);wait(50);
  go(3,3);push('right',2);go(8,3);go(12,3);go(13,3);
  shaft(5,8,6);go(4,6);go(2,6);push('right',2);
  shaft(10,8,6);go(9,6);go(7,6);push('right',2);
  go(14,6);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,6,'up');
  go(5,3);push('right',3);
  go(4,1);push('right');go(8,3);push('right',3);break;
 case 49:
  go(10,3);go(7,2);release(6,2,'right',true);assert.equal(robbyTile(g,11,3),'empty');
  shaft(9,5,3);shaft(12,5,3);
  release(4,2,'left',true);go(11,3);push('left');
  release(2,2,'left',true);go(9,3);push('right',2);
  shaft(4,8,6);go(3,6);go(1,6);push('right',2);
  shaft(7,9,7);go(6,7);go(4,7);push('right',2);
  shaft(14,4,2);go(12,2);push('right');break;

 }
 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${level+1} at ${gate.x},${gate.y}`);
 wait(100);
 if(stopBeforeExit)return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,go,safeSupports};
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,flowers?1000:800);
 assert.equal(g.objects.length,level>=45?5:4);
 assert.ok(g.objects.every(o=>g.circuits?.some(c=>c.plates.some(p=>o.x===p.x&&o.y===p.y))),'every surviving weight has a real job');
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,go,safeSupports};
}
for(let level=40;level<50;level++){
 test(`balance workshop ${level+1}: complete real-input solution without false dead ends`,()=>{solve(level);});
 test(`balance workshop ${level+1}: slow preparation and long pauses remain safe`,()=>{solve(level,1000,true);});
 test(`balance workshop ${level+1}: all conveyor starting phases`,()=>{for(const delay of [1,2,25])solve(level,delay);});
}

test('chapter five has ten authored, moss-covered boards and continues the four-weight baseline',()=>{
 assert.throws(()=>robbyBalanceRows(39));assert.throws(()=>robbyBalanceRows(50));assert.throws(()=>robbyBalanceRows(40.5));
 const layouts=[];
 for(let level=40;level<50;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);layouts.push(rows.join('\n'));
  assert.deepEqual(rows,robbyBalanceRows(level));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.objects.filter(o=>o.kind!=='bomb').length,level<45?4:5);
  assert.equal(g.objects.filter(o=>o.kind==='bomb').length,[42,46,49].includes(level)?1:0);
  assert.equal(g.portals?.length,level===41?0:1);assert.equal(robbyHasPossibleRoute(g),true);
  assert.equal(g.mowers?.length,0);assert.equal(g.magnets?.length,0);assert.equal(g.barriers?.length,0);
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]==='empty'){
   const x=id%16,y=Math.floor(id/16);assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y),'ordinary floors start covered with moss');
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
 for(const i of [42,46]){const g=newRobby(robbyLevelRows(i));g.objects=g.objects.filter(o=>o.kind!=='bomb');assert.equal(robbyHasPossibleRoute(g),false,`optional bomb in ${i+1}`);}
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

test('the quiet four courtyards keep both a collectible optional flower route and an untimed solution',()=>{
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


test('workshop 46: two early deliveries remain recoverable via the independent moss-covered service route',()=>{
 for(const slow of [false,true]){const {deliveries}=solve(45,slow?1000:0,slow,false,true);assert.equal(deliveries.size,2);}
});

test('workshop 41: digging the soft foundation loses the delivered weight and is detected without a death',()=>{
 const {g,go,safeSupports}=solve(40,0,false,false,false,true);
 safeSupports.delete('5,7');go(5,7);
 for(const d of ['up','down','left'] as const)stepRobby(g,d);
 for(let i=0;i<30;i++)stepRobby(g);
 assert.equal(g.phase,'playing');assert.ok(g.objects.some(o=>o.x===5&&o.y===7));assert.equal(robbyHasPossibleRoute(g),false);
});

test('staging ledges survive their upper releases; the shared final address carries three different loads',()=>{
 for(const [level,x,y] of [[41,5,5],[47,7,5]]){
  const {g}=solve(level);assert.equal(robbyTile(g,x,y),'fragile');assert.equal(g.floors?.find(f=>f.x===x&&f.y===y)?.breakAt,undefined);
 }
 const {cargoWarps,deliveries,blasts}=solve(49);assert.equal(cargoWarps,3);assert.equal(deliveries.size,3);assert.equal(blasts,1);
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
