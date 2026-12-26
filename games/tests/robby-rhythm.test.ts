import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyBarrierOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction,type RobbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyFlowerState} from '../src/lib/robby-flowers.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyRhythmRows} from '../src/lib/robby-rhythm-levels.ts';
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
function solve(level:number,delay=0,slow=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 const safeSupports=new Set(({60:['11,4'],61:['5,5'],62:[],64:['10,4','3,8'],65:['6,4','10,4','13,7'],66:['12,4','5,2'],67:['3,8'],68:['5,3']} as Record<number,string[]>)[level]??[]);
 let cargoWarps=0,robotWarps=0,blasts=0,mowerStops=0,mown=0;const deliveries=new Set<number>();
 const freightTrips:{id:number;from:{x:number;y:number};to:{x:number;y:number}}[]=[];
 const assigned=new Map<string,number>();let reassigned=0;
 const plates=g.circuits!.flatMap(c=>c.plates),checkedRoutes=new Set<string>(),laserDeliveries=new Set<string>();
 const tick=(d?:Direction)=>{
  if(d){const [dx,dy]=ROBBY_DELTAS[d],o=g.objects.find(o=>o.x===g.player.x+dx&&o.y===g.player.y+dy);if(o&&robbyTile(g,o.x+dx,o.y+dy)==='barrier')laserDeliveries.add((o.x+dx)+','+(o.y+dy));}
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);freightTrips.push({id:w.entity,from:{...w.from},to:{...w.to}});}}
  assert.equal(g.events.some(e=>e.kind==='crate-burn'),false,'prepared handovers never park freight on a closing laser');
  mown+=g.events.filter(e=>e.kind==='mow').length;
  blasts+=g.events.filter(e=>e.kind==='explode').length;mowerStops+=g.events.filter(e=>e.kind==='mower-break').length;
  for(const p of plates){const key=p.x+','+p.y,o=g.objects.find(o=>o.x===p.x&&o.y===p.y);
   if(assigned.has(key)&&assigned.get(key)!==o?.id){reassigned++;assigned.delete(key);}
   if(o&&!assigned.has(key))assigned.set(key,o.id);
  }
  assert.notEqual(g.phase,'lost',`crushed in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects})}`);
  const routeKey=JSON.stringify([g.player,g.tiles,g.objects.map(o=>[o.id,o.x,o.y,o.moving]),g.mowers?.map(m=>[m.x,m.y]),g.circuits]);
  if(!checkedRoutes.has(routeKey))assert.equal(robbyHasPossibleRoute(g),true,`false dead end in ${level+1}, tick ${g.tick}: ${JSON.stringify({p:g.player,o:g.objects,b:g.blasts,rows:g.tiles.map((t,i)=>t==='brick'?[i%16,Math.floor(i/16)]:null).filter(Boolean)})}`);
  checkedRoutes.add(routeKey);
 };
 const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
 const go=(x:number,y:number,settle=true)=>{
  for(let tries=0;tries<800;tries++){
   if(g.player.x===x&&g.player.y===y)return;
   const queue=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const nx=p.x+dx,ny=p.y+dy,t=robbyTile(g,nx,ny),target=nx===x&&ny===y;
     if(safeSupports.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&!['collected','removed','gone'].includes(robbyFlowerState(f,g.tick).phase)))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||g.mowers?.some(m=>m.x===nx&&m.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     const warp=robbyTransportTarget(g,nx,ny),to=warp??{x:nx,y:ny};
     if(warp&&(g.objects.some(o=>o.x===to.x&&o.y===to.y)||g.objects.some(o=>o.x===to.x&&o.y===to.y-1)))continue;
     queue.push({...to,path:[...p.path,d]});
    }
   }
   if(!path?.length){tick();continue;}
   const [dx,dy]=ROBBY_DELTAS[path[0]],nx=g.player.x+dx,ny=g.player.y+dy;
   if(robbyTile(g,nx,ny)==='barrier'&&!robbyBarrierOpen({...g,tick:g.tick+1},nx,ny)){tick();continue;}
   assert.ok(path?.length,`no route in ${level+1} to ${x},${y} from ${g.player.x},${g.player.y}: ${JSON.stringify(g.objects)}`);
   tick(path[0]);if(slow&&settle&&!robbyBeltDirection(g,g.player.x,g.player.y))wait(12);
  }
  assert.fail(`navigation stalled to ${x},${y} from ${JSON.stringify(g.player)} objects ${JSON.stringify(g.objects)}`);
 };
 const shaft=(x:number,bottom:number,top:number)=>{for(let y=bottom;y>=top;y--)go(x,y);};
 const push=(d:Direction,n=1,escape?:Direction)=>{for(let i=0;i<n;i++){
  const [dx,dy]=ROBBY_DELTAS[d],o=g.objects.find(o=>o.x===g.player.x+dx&&o.y===g.player.y+dy);
  assert.ok(o,`nothing to push ${d} from ${g.player.x},${g.player.y}: ${JSON.stringify({objects:g.objects,mowers:g.mowers,circuits:g.circuits})}`);
  for(let n=0;robbyTile(g,o.x+dx,o.y+dy)==='barrier'&&!robbyBarrierOpen({...g,tick:g.tick+1},o.x+dx,o.y+dy)&&n<100;n++)tick();
  tick(d);assert.ok(g.events.some(e=>e.kind==='push'),`blocked push ${d} from ${g.player.x},${g.player.y}`);if(escape)tick(escape);wait(12);
 }};
 const release=(x:number,y:number,d:Direction,fragile=false)=>{go(x,y,false);tick(d);wait(fragile?50:35);};
 wait(delay);
 switch(level){
 case 69:
  shaft(5,6,5);go(7,5);push('left');wait(80);
  shaft(11,4,2);go(9,2);push('right');
  shaft(7,5,3);go(9,3);push('left');shaft(9,5,3);go(8,3);
  for(const x of [3,4,5]){
   go(x,2,false);tick(x===5?'left':'down');go(10,7,false);wait(50);for(let n=0;!g.objects.some(o=>o.x===5&&o.y===3)&&n<1500;n++)tick();go(4,3);push('right');wait(15);go(10,7);push('right');wait(15);go(7,3);push('right');
  }
  shaft(12,9,8);go(14,8);push('left');
  shaft(4,9,8);go(3,8);go(1,8);push('right',2);wait(260);go(1,5);push('right');break;
 case 68:
  shaft(4,5,2);shaft(6,5,2);go(6,2);push('left');
  go(4,7);push('left');wait(25);go(4,2);push('right');
  safeSupports.delete('5,3');go(5,3);
  shaft(14,4,2);go(12,2);push('right');
  shaft(7,9,7);go(5,7);push('right');
  shaft(12,9,7);go(10,7);push('right');wait(180);
  shaft(10,9,7);go(8,7);push('right');wait(260);
  go(14,6);push('left');wait(25);go(4,7);push('left');wait(40);break;
 case 67:
  shaft(2,9,7);shaft(4,9,7);go(4,7);push('left');
  shaft(9,9,7);go(7,7);push('right');
  shaft(12,9,7);go(10,7);push('right');wait(180);
  shaft(7,9,7);go(5,7);push('right');
  shaft(5,7,5);go(7,5);push('left');wait(260);assert.equal(robbyTile(g,12,2),'empty');
  go(11,2);tick('left');tick('right');wait(25);go(2,7);push('right');
  safeSupports.delete('3,8');shaft(3,9,8);go(11,2);push('left');wait(30);
  shaft(8,7,5);go(10,5);push('left');break;
 case 66:
  shaft(11,5,4);go(13,3);push('left');safeSupports.delete('12,4');shaft(12,5,4);
  shaft(5,6,5);go(3,4);push('right');shaft(4,6,4);
  go(6,9);wait(260);go(1,8); // switch III: helper on, magnetic field off
  for(const x of [7,8,9])go(x,2);go(8,1);go(6,9);go(7,9);wait(60);
  shaft(14,6,4);go(12,4,false);push('right');
  shaft(10,9,7);go(8,7);push('right');
  go(6,9);go(5,9);go(5,8);shaft(4,9,8);go(6,9);go(7,9);go(2,8);push('right');
  shaft(8,9,7);go(6,7);push('right');
  shaft(13,9,7);go(11,7);push('right');break;
 case 65:
  shaft(5,5,4);shaft(7,5,4);go(7,3);push('left');
  go(4,6);push('left');wait(25);go(5,3);push('right');
  safeSupports.delete('6,4');shaft(6,5,4);
  go(12,6);push('right');safeSupports.delete('13,7');
  shaft(6,9,8);go(4,8);tick('right');tick('right');wait(15);push('left');
  shaft(11,9,7);go(13,7);push('left');wait(260);
  shaft(9,5,4);shaft(11,5,4);go(10,5);go(11,3);tick('left');tick('left');wait(25);push('right',1,'left');
  safeSupports.delete('10,4');go(10,4,false);tick('left');wait(260);break;
 case 64:
  shaft(9,5,4);shaft(11,5,4);go(11,3);push('left');
  shaft(4,9,7);go(2,7);push('right');safeSupports.delete('3,8');
  shaft(1,9,8);go(3,8);push('left');
  shaft(14,4,2);go(12,2);push('right');
  shaft(13,9,7);go(11,7);push('right');
  shaft(6,9,7);go(4,7);push('right');
  shaft(9,9,7);go(7,7);push('right');wait(260);assert.equal(robbyTile(g,3,2),'empty');
  go(4,2);tick('right');tick('left');wait(25);go(9,3);push('right');
  safeSupports.delete('10,4');shaft(10,5,4);go(4,2);push('right');wait(30);break;
 case 63:
  go(5,4);push('left');
  shaft(14,6,4);go(12,4,false);push('right');
  shaft(6,9,8);go(4,8);push('right');wait(180);
  shaft(3,8,7);go(1,7);push('right');
  shaft(12,8,7);go(10,7);push('right');wait(35);go(3,4);push('right');wait(25);go(10,7);push('right');
  shaft(10,8,7);go(8,7);push('right');break;
 case 62:
  shaft(5,6,5);go(7,5);push('left');
  shaft(10,9,7);go(8,7);push('right');
  shaft(7,5,3);go(9,3);push('left');
  shaft(9,5,3);go(8,3);
  for(const x of [3,5]){
   release(x,2,'right',true);go(4,3);push('right');wait(15);go(10,7);push('right');wait(15);go(7,3);push('right');
  }
  shaft(12,9,8);go(14,8);push('left');
  shaft(4,9,8);go(3,8);go(1,8);push('right',2);wait(260);for(let n=0;!g.objects.some(o=>o.x===2&&o.y===5)&&n<1200;n++)tick();go(1,5);push('right');break;
 case 61:
  shaft(4,6,5);shaft(6,6,5);go(6,4);push('left');
  go(11,6);push('right');wait(25);go(4,4);push('right');
  safeSupports.delete('5,5');shaft(5,6,5);
  shaft(10,6,4);go(8,4);push('right');
  shaft(11,9,8);go(9,8);push('right');
  shaft(3,9,8);go(1,8);push('right');
  shaft(6,9,8);go(4,8);push('right');wait(260);go(2,4);push('right');break;
 case 60:
  shaft(10,5,4);shaft(12,5,4);go(12,3);push('left');
  go(1,6);push('right');wait(25);go(10,3);push('right');
  safeSupports.delete('11,4');shaft(11,5,4);
  shaft(1,9,8);go(3,8);push('left');
  shaft(9,4,2);go(7,2);push('right');
  shaft(14,4,2);go(12,2);push('right');
  shaft(6,9,7);go(4,7);push('right');
  shaft(9,9,7);go(7,7);push('right');wait(260);break;
 }
 for(const c of g.circuits??[])if(!(level===66&&c.channel===3))for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`closed gate ${gate.x},${gate.y}: ${JSON.stringify(g.objects)}`);
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,mowerStops,mown,freightTrips,reassigned,laserDeliveries};
}
const completed=new Map<number,ReturnType<typeof solve>>();
for(let level=60;level<70;level++)test(`rhythm ${level+1}: complete real-input solution`,()=>{
 const s=solve(level);completed.set(level,s);
 if(level!==63)assert.ok(s.mown>0,'the helpers actually mow');assert.equal(s.mowerStops,level===63?0:level===65?2:1,'released shaft helpers are stopped by their freight');
 assert.ok(s.laserDeliveries.size>=2,'at least two lasers participate in freight handovers');
 assert.equal(s.blasts,[64,67].includes(level)?1:0);
 const live=[63,67,68,69].includes(level)?1:0;assert.equal(s.g.mowers?.length,live);
 for(const c of s.g.circuits??[])if(c.plates.length)assert.equal(robbyCircuitInputs(s.g,c.channel).powered,true);
 const finish=robbySnapshot(s.g);finish.phase='playing';finish.player={...newRobby(robbyLevelRows(level)).player};
 for(const o of finish.objects){
  const c=finish.circuits!.find(c=>c.plates.some(p=>o.x===p.x&&o.y===p.y));
  if(!c)continue; // a blocking crate has a separate, tested helper-trapping job.
  const copy=robbySnapshot(finish);copy.objects=copy.objects.filter(w=>w.id!==o.id);
  assert.equal(walkingArea(copy).has(copy.tiles.indexOf('exit')),false,`unnecessary final weight ${level+1} at ${o.x},${o.y}`);
 }
 if(live){const copy=robbySnapshot(finish);copy.mowers=[];assert.equal(walkingArea(copy).has(copy.tiles.indexOf('exit')),false,'the pinned helper is a required input');}
});

for(let level=60;level<70;level++)test(`rhythm ${level+1}: patient play and late arrival`,()=>{solve(level,1000,true);});

test('chapter seven preserves eight to ten inputs with helpers and functional laser fields throughout',()=>{
 assert.throws(()=>robbyRhythmRows(59));assert.throws(()=>robbyRhythmRows(70));assert.throws(()=>robbyRhythmRows(60.5));
 const layouts=[];
 for(let level=60;level<70;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);layouts.push(rows.join('\n'));
  assert.deepEqual(rows,robbyRhythmRows(level));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.circuits!.reduce((sum,c)=>sum+c.plates.length,0),level===69?10:level>=64?9:8);
  assert.equal(g.mowers?.length,level>=65&&level!==66?2:1);assert.equal(g.barriers?.length,[2,2,3,3,3,4,4,4,4,5][level-60]);
  assert.equal(robbyHasPossibleRoute(g),true);
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]==='empty'){
   const x=id%16,y=Math.floor(id/16);assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y)||g.mowers?.some(m=>m.x===x&&m.y===y),'ordinary floors start moss-covered');
  }
  const open=robbySnapshot(g);open.tiles=open.tiles.map(t=>t==='brick'?'empty':t);const all=walkingArea(open,0);
  // Sealed helper cages are functional workspaces, not player corridors.
  for(const m of g.mowers??[])for(const id of walkingArea({...open,player:{x:m.x,y:m.y}},0))all.add(id);
  for(let id=0;id<g.tiles.length;id++)if(!['wall','magnet'].includes(g.tiles[id]))assert.ok(all.has(id),`isolated floor ${level+1} at ${id%16},${Math.floor(id/16)}`);
  for(const c of g.circuits??[])for(const gate of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,gate.x+dx,gate.y+dy)!=='wall').length>=2,`walled-in gate ${level+1}`);
  for(const c of g.circuits??[])if(c.plates.length)assert.equal(walkingArea(open,c.channel).has(g.tiles.indexOf('exit')),false,`exit bypass of ${c.channel} in ${level+1}`);
 }
 assert.equal(new Set(layouts).size,10);
});

test('chapter seven has unique translated titles, substantial hints and existing preview assets',async()=>{
 const {robbyPreviewIndex}=await import('../src/lib/robby-campaign-copy.ts'),{existsSync}=await import('node:fs');
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=60;i<70;i++){assert.ok(c.bodies[i].length>140);assert.ok(existsSync(new URL(`../public/images/robby-levels/level-${String(robbyPreviewIndex(i)+1).padStart(2,'0')}.webp`,import.meta.url)));}
 }
 for(let i=60;i<70;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).bodies[i])).size,4);
});

for(let level=60;level<70;level++)test(`rhythm ${level+1}: shifted laser and helper phases`,()=>{for(const delay of [7,24,47])solve(level,delay);});

test('mobile helpers are pinned onto required plates, not decorative wandering hazards',()=>{
 for(const [level,x,y,bx,by] of [[63,9,4,8,4],[67,6,3,5,3],[68,8,4,9,4],[69,10,9,9,9]]){
  const {g}=completed.get(level)??solve(level);
  assert.ok(g.mowers?.some(m=>m.x===x&&m.y===y));assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===bx&&o.y===by));
  const circuit=g.circuits!.find(c=>c.plates.some(p=>p.x===x&&p.y===y))!;
  for(const remove of [false,true]){
   const check={...robbySnapshot(g),phase:'playing' as const,events:[]};check.player={...newRobby(robbyLevelRows(level)).player};
   if(remove)check.objects=check.objects.filter(o=>o.x!==bx||o.y!==by);
   let lostSupply=false;for(let i=0;i<300;i++){stepRobby(check);lostSupply ||= !robbyCircuitInputs(check,circuit.channel).powered;}
   assert.equal(lostSupply,remove,'only its delivered blocking crate can keep the helper supply permanent');
  }
  assert.ok(g.objects.every(o=>o.x===bx&&o.y===by||g.circuits?.some(c=>c.plates.some(p=>p.x===o.x&&p.y===o.y))),'remaining cargo has a plate or trapping job');
 }
});

test('the finale deepens the relay into three separate shipments and a three-storey supply',()=>{
 const mid=completed.get(62)??solve(62),last=completed.get(69)??solve(69);
 for(const [s,n] of [[mid,2],[last,3]] as const){
  assert.equal(s.freightTrips.filter(t=>t.from.x===6&&t.from.y===3).length,n);
  assert.equal(s.freightTrips.filter(t=>t.from.x===12&&t.from.y===7).length,n);
 }
 for(const y of [3,4,5])assert.ok(last.g.objects.some(o=>o.x===9&&o.y===y));
 assert.ok(mid.g.objects.some(o=>o.x===9&&o.y===4));assert.equal(mid.g.mowers?.length,0);assert.equal(last.g.mowers?.length,1);
});

test('room plans are distinct even after mirroring, except for the declared finale relay reprise',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+60));
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
  if(i===2&&j===9)continue; // 70 deliberately revisits 63 with an extra freight floor and mobile launch supply.
  for(const mx of [false,true])for(const my of [false,true]){
   let differences=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))differences++;
   assert.ok(differences>=24,`repeated room plan ${i+61}/${j+61}; structural guard, not a difficulty score`);
  }
 }
});
