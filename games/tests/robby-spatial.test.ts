import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyBeltDirection,robbyGateOpen,robbyTransportTarget,robbySnapshot,ROBBY_DELTAS,type Direction,type RobbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyFlowerState} from '../src/lib/robby-flowers.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbySpatialRows} from '../src/lib/robby-spatial-levels.ts';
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
function solve(level:number,delay=0,slow=false,flowers=false,stopBeforeExit=false){
 const g=newRobby(robbyLevelRows(level)),inputs:(Direction|undefined)[]=[];
 const safeSupports=new Set(({50:['5,5','11,8'],51:['12,7'],52:['7,5','4,6'],53:[],54:[],55:['9,3'],56:['4,8','9,5','8,5','3,4'],57:['13,5'],58:['11,5','10,5','13,3','2,4'],59:['11,8']} as Record<number,string[]>)[level]??[]);
 const rollingEdges=new Set(({50:['13,7'],57:['5,2']} as Record<number,string[]>)[level]??[]);
 let cargoWarps=0,robotWarps=0,blasts=0,mowerStops=0;const deliveries=new Set<number>();
 const freightTrips:{id:number;from:{x:number;y:number};to:{x:number;y:number}}[]=[];
 const stages=new Map<string,RobbySnapshot>(),mark=(name:string)=>stages.set(name,robbySnapshot(g));
 const assigned=new Map<string,number>();let reassigned=0;
 const plates=g.circuits!.flatMap(c=>c.plates);
 const tick=(d?:Direction)=>{
  inputs.push(d);stepRobby(g,d);
  for(const w of g.warps??[])if(w.tick===g.tick){if(w.entity==='robot')robotWarps++;else{cargoWarps++;deliveries.add(w.entity);freightTrips.push({id:w.entity,from:{...w.from},to:{...w.to}});}}
  blasts+=g.events.filter(e=>e.kind==='explode').length;mowerStops+=g.events.filter(e=>e.kind==='mower-break').length;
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
     if(!target&&rollingEdges.has(nx+','+ny)||safeSupports.has(nx+','+ny)||['wall','brick','magnet'].includes(t)||!target&&(t==='fragile'||t==='switch'||g.flowers?.some(f=>f.x===nx&&f.y===ny&&!['collected','removed','gone'].includes(robbyFlowerState(f,g.tick).phase)))||t==='gate'&&!robbyGateOpen(g,nx,ny)||t==='exit'&&g.hearts!==g.total||g.objects.some(o=>o.x===nx&&o.y===ny)||g.mowers?.some(m=>m.x===nx&&m.y===ny)||!target&&g.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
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
 if(flowers){assert.equal(level,54);wait(28);go(1,4);go(9,2);}
 switch(level){
 case 50:
  shaft(11,5,3);go(9,3);push('right');mark('dock-cleared');
  shaft(5,4,2);go(4,2);go(2,2);push('right',2);
  go(10,3);shaft(9,5,3);release(6,2,'right',true);go(11,3);push('left');
  mark('before-II');shaft(14,4,2);go(13,2);go(11,2);push('right',2);wait(50);mark('after-II');
  go(3,8);go(1,8);push('right');
  go(14,7);go(14,9);go(13,9);go(14,9);go(14,8);go(13,8);release(13,7,'right');safeSupports.delete('11,8');break;
 case 51:
  go(1,5);go(2,5);go(2,8);go(4,8);push('left');
  release(5,2,'right',true);go(3,5);push('left');
  release(7,2,'right',true);mark('I-opens-service');
  go(13,6);go(12,6);go(10,6);push('right',2);mark('resident-cleared');safeSupports.delete('12,7');
  shaft(11,8,3);go(11,6); // do not stand beneath the next arrival
  go(7,9);go(6,9);release(9,2,'left',true);
  shaft(14,4,2);go(13,2);go(11,2);push('right',2);break;
 case 52:
  go(1,9);go(1,8);go(1,7);go(3,7);push('left');mark('stack-separated');
  go(13,5);shaft(13,5,3);go(11,3);push('right');
  go(12,3);shaft(11,5,3);
  go(4,8);go(3,8);go(1,8);push('right',2);go(13,3);push('left');
  safeSupports.delete('7,5');release(7,5,'left');mark('bridge-built');
  go(6,5);go(4,5);push('right',3);mark('I-opens-lower');
  shaft(11,9,7);go(13,7);push('left');break;

 case 53:
  shaft(7,5,3);go(9,3);push('left');mark('first-support');
  go(8,3);shaft(9,5,3);
  for(const x of [5,3]){
   release(x,2,'right',true);go(10,7);push('right');
   go(7,3);push('right');
  }
  shaft(4,9,7);go(1,7);push('right',2);
  shaft(11,4,2);go(13,2);push('left');
  go(12,9);go(12,8);go(14,8);push('left');break;
 case 54:
  shaft(13,5,3);go(11,3);push('right');go(12,3);shaft(11,5,3);
  shaft(6,7,5);go(8,5);push('left');
  go(4,9);go(4,8);go(4,7);go(3,8);go(1,8);push('right',2);
  go(9,9);go(9,8);go(7,8);push('right');wait(220);mark('mower-dispatched');
  go(13,3);push('left');
  shaft(13,9,7);go(11,7);push('right');break;
 case 55:
  go(8,4);release(3,2,'right',true);assert.equal(robbyTile(g,8,5),'empty');
  go(11,9);go(11,8);go(13,8);push('left');mark('low-dock-cleared');
  go(12,8);go(13,9);go(13,8);release(6,2,'right',true);go(11,8);push('right');
  go(4,3);go(10,7);go(8,7);push('right');mark('C-waits');
  shaft(7,9,7);go(6,7);go(4,7);push('right',2);wait(20);go(6,3);push('left');
  shaft(8,7,2);go(9,2);go(11,2);push('left',2);shaft(3,9,7);go(1,7);push('right');break;
 case 56:
  shaft(7,5,4);go(8,4);go(10,4);push('left',2);mark('A-dock-cleared');
  shaft(10,6,4);release(2,2,'right',true);go(8,4);push('right');safeSupports.delete('9,5');go(9,5);
  go(3,7);push('right');mark('B-waits');safeSupports.delete('4,8');
  go(4,9);go(4,8);go(3,8);go(1,8);push('right',2);
  shaft(8,9,7);go(6,7);push('right');
  go(9,5);wait(30);push('right');mark('B-crosses-on-I');
  safeSupports.delete('3,4');shaft(3,5,4);go(4,4);go(10,2);release(9,2,'right',true);go(5,4);push('left');
  shaft(13,5,2);go(11,2);push('right');break;
 case 57:
  go(1,9);go(1,8); // disable magnet before excavating its pull line
  shaft(11,6,4);go(13,4);push('left');
  for(const x of [8,7,6,5])go(x,2);go(1,9);go(1,8);go(3,2);push('right');wait(30);
  mark('magnet-delivered');
  go(4,9);go(4,8);go(3,8);go(1,8);push('right',2);
  shaft(7,6,5);go(6,5);go(5,2);go(11,2);release(10,2,'right',true);go(5,5);push('right');
  go(2,5);go(3,5);release(13,2,'right',true);go(4,5);push('left');
  go(6,9);go(6,8);go(4,8);push('right');shaft(8,9,7);go(10,7);push('left');break;
 case 58:
  go(6,2);go(6,1);go(8,1);push('left');
  shaft(14,4,2);go(12,2);push('right');mark('rescue-access');safeSupports.delete('13,3');
  shaft(9,6,4);go(12,4);push('left',2);safeSupports.delete('11,5');safeSupports.delete('10,5');mark('rescued');
  go(11,5);release(3,2,'right',true);assert.equal(robbyTile(g,12,5),'empty');
  shaft(13,7,5);release(1,2,'right',true);go(10,5);push('right',2);
  safeSupports.delete('2,4');shaft(2,5,4);go(4,4);push('left');
  shaft(4,9,7);go(6,7);push('left');shaft(8,9,7);go(6,7);push('right');break;
 case 59:
  shaft(5,7,5);go(7,5);push('left');mark('III-before-resident');
  go(12,9);go(12,8);go(14,8);push('left');
  go(14,8);go(14,7);release(14,6,'left');mark('relay-open');
  shaft(7,5,3);go(9,3);push('left');go(8,3);shaft(9,5,3);
  for(const x of [5,3]){
   release(x,2,'right',true);go(10,7);push('right');go(7,3);push('right');
  }
  shaft(4,9,7);go(1,7);push('right',2);shaft(11,4,2);go(13,2);push('left');safeSupports.delete('11,8');break;
 }
 for(const c of g.circuits??[])for(const gate of c.gates)assert.equal(robbyGateOpen(g,gate.x,gate.y),true,`gate ${level+1} at ${gate.x},${gate.y}: ${JSON.stringify(g.objects)}`);
 wait(100);
 if(stopBeforeExit)return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,mowerStops,go,safeSupports,freightTrips,reassigned,stages};
 for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]==='heart')go(i%g.width,Math.floor(i/g.width));
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));
 assert.equal(g.phase,'won');assert.equal(g.hearts,8);assert.equal(g.score,flowers?1000:800);
 assert.equal(g.objects.length,level===59?8:level>=56?7:6);
 assert.ok(g.objects.every(o=>g.circuits?.some(c=>c.plates.some(p=>o.x===p.x&&o.y===p.y))),'every surviving weight has a real job');
 const replay=newRobby(robbyLevelRows(level));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));return {g,inputs,cargoWarps,deliveries,robotWarps,blasts,mowerStops,go,safeSupports,freightTrips,reassigned,stages};
}
for(let level=50;level<60;level++){
 test(`spatial workshop ${level+1}: complete real-input solution without false dead ends`,()=>{solve(level);});
 test(`spatial workshop ${level+1}: slow preparation and long pauses remain safe`,()=>{solve(level,1000,true);});
 test(`spatial workshop ${level+1}: all conveyor starting phases`,()=>{for(const delay of [1,2,25])solve(level,delay);});
}

test('chapter six has six to eight necessary weights, distinct layouts and no empty starting lawn',()=>{
 assert.throws(()=>robbySpatialRows(49));assert.throws(()=>robbySpatialRows(60));assert.throws(()=>robbySpatialRows(50.5));
 const layouts=[];
 for(let level=50;level<60;level++){
  const rows=robbyLevelRows(level),g=newRobby(rows);layouts.push(rows.join('\n'));
  assert.deepEqual(rows,robbySpatialRows(level));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.objects.filter(o=>o.kind!=='bomb').length,level===59?8:level>=56?7:6);
  assert.equal(g.objects.filter(o=>o.kind==='bomb').length,[50,55,58].includes(level)?1:0);
  assert.equal(g.portals?.length,[2,1,1,3,2,3,2,3,2,3][level-50]);assert.equal(robbyHasPossibleRoute(g),true);
  assert.equal(g.mowers?.length,level===54?1:0);assert.equal(g.magnets?.length,level===57?1:0);assert.equal(g.barriers?.length,0);
  for(let id=0;id<g.tiles.length;id++)if(g.tiles[id]==='empty'){
   const x=id%16,y=Math.floor(id/16);assert.ok(g.player.x===x&&g.player.y===y||g.objects.some(o=>o.x===x&&o.y===y)||g.mowers?.some(m=>m.x===x&&m.y===y),'ordinary floors start covered with moss');
  }
  for(const c of g.circuits??[]){
   if(c.switches?.length){assert.equal(c.gates.length,0);assert.equal(c.plates.length,0,'routing switches must not bypass freight');}
   for(const p of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,p.x+dx,p.y+dy)!=='wall').length>=2,`walled-in gate ${level+1} at ${p.x},${p.y}`);
  }
  const noBricks=robbySnapshot(g);noBricks.tiles=noBricks.tiles.map(t=>t==='brick'?'empty':t);
  const all=walkingArea(noBricks,0);
  for(let id=0;id<g.tiles.length;id++)if(!['wall','magnet'].includes(g.tiles[id]))assert.ok(all.has(id),`isolated floor ${level+1} at ${id%16},${Math.floor(id/16)}`);
 }
 assert.equal(new Set(layouts).size,10);
});

test('every exit circuit cuts the route, even with other gates open and blast partitions removed',()=>{
 for(let i=50;i<60;i++){
  const g=newRobby(robbyLevelRows(i)),exit=g.tiles.indexOf('exit');g.tiles=g.tiles.map(t=>t==='brick'?'empty':t);
  for(const c of g.circuits??[])if(c.gates.length)assert.equal(walkingArea(g,c.channel).has(exit),false,`bypass of channel ${c.channel} in ${i+1}`);
  assert.equal(walkingArea(g,0).has(exit),true);
 }
});

test('each delivered weight has a real exit job; no isolated decorative plates',()=>{
 for(let i=50;i<60;i++){
  const {g}=solve(i);g.phase='playing';g.player=newRobby(robbyLevelRows(i)).player;
  for(const o of g.objects){
   const copy=robbySnapshot(g);copy.objects=copy.objects.filter(w=>w.id!==o.id);
   const c=g.circuits!.find(c=>c.plates.some(p=>o.x===p.x&&o.y===p.y))!;
   assert.ok(c.gates.some(gate=>!robbyGateOpen(copy,gate.x,gate.y)));
   assert.equal(walkingArea(copy).has(copy.tiles.indexOf('exit')),false,`unnecessary final weight in ${i+1}`);
  }
 }
});

test('the finale revisits the relay with a different required dependency graph, not another tutorial',()=>{
 const mid=solve(53),final=solve(59);
 assert.equal(mid.g.objects.length,6);assert.equal(final.g.objects.length,8);
 assert.equal(mid.g.circuits!.filter(c=>c.gates.length).length,2);assert.equal(final.g.circuits!.filter(c=>c.gates.length).length,3);
 assert.equal(final.freightTrips.filter(t=>t.from.x===6&&t.from.y===3).length,2);
 assert.equal(final.freightTrips.filter(t=>t.from.x===12&&t.from.y===7).length,2);
 const start=final.stages.get('III-before-resident')!;
 assert.equal(robbyGateOpen(start,10,7),false);assert.ok(start.objects.some(o=>o.x===5&&o.y===7));
 assert.ok(start.objects.some(o=>o.x===8&&o.y===3),'upper resident has not yet blocked the earlier pushing position');
 assert.equal(robbyGateOpen(final.stages.get('relay-open')!,10,7),true);
});

test('51 continues 50 with a resident dock and a genuinely automatic II-triggered bomb',()=>{
 const {stages,blasts,freightTrips}=solve(50),before=stages.get('before-II')!,after=stages.get('after-II')!;
 assert.ok(before.objects.some(o=>o.kind==='bomb'&&o.x===10&&o.y===6));assert.equal(robbyGateOpen(before,10,7),false);
 assert.equal(robbyGateOpen(after,10,7),true);assert.equal(blasts,1);assert.equal(after.objects.some(o=>o.kind==='bomb'),false);
 assert.ok(freightTrips.some(t=>t.from.x===10&&t.from.y===8));assert.equal(robbyTile(after,3,7),'empty');
});

test('52 requires three I deliveries before the resident unloading floor; its switch only routes freight',()=>{
 const {stages}=solve(51),s=stages.get('I-opens-service')!;
 assert.equal(robbyCircuitInputs(s,1).required,3);assert.equal(robbyCircuitInputs(s,1).powered,true);
 assert.ok(s.objects.some(o=>o.x===11&&o.y===6));assert.equal(robbyGateOpen(s,12,5),true);
 assert.ok(stages.get('resident-cleared')!.objects.some(o=>o.x===13&&o.y===6));
});

test('53 actually crosses above the bridge crate and separates its initial stack before freight',()=>{
 const {stages,g}=solve(52);assert.ok(stages.get('stack-separated')!.objects.some(o=>o.x===1&&o.y===9));
 assert.ok(stages.get('bridge-built')!.objects.some(o=>o.x===7&&o.y===6));
 assert.ok(g.objects.some(o=>o.kind==='rock'&&o.x===8&&o.y===5));
 assert.equal(robbyTile(g,4,6),'moss','do not silently remove the sphere’s left support');
});

test('55 keeps its helper contained during long waits and stops it with the required delivery',()=>{
 for(const delay of [0,7,25,1000]){
  const g=newRobby(robbyLevelRows(54));for(let i=0;i<delay;i++)stepRobby(g);
  assert.equal(g.objects.find(o=>o.x===3&&o.y===1)?.kind,'crate');assert.equal(g.mowers?.length,1);
  assert.ok(g.mowers!.every(m=>m.x===3&&m.y>=4&&m.y<=5));assert.equal(robbyHasPossibleRoute(g),true);
 }
 const {g,stages,mowerStops}=solve(54);assert.equal(stages.get('mower-dispatched')!.mowers?.length,0);
 assert.equal(mowerStops,1);assert.ok(g.objects.some(o=>o.x===11&&o.y===5));
});

test('55 offers a complete optional flower route without a deadline on required progress',()=>{solve(54,0,false,true);solve(54,1000,true);});

test('56 and 57 really park remote cargo above a closed gate before releasing it',()=>{
 const a=solve(55).stages.get('C-waits')!;assert.equal(robbyGateOpen(a,5,3),false);assert.ok(a.objects.some(o=>o.x===5&&o.y===2));
 const b=solve(56),waiting=b.stages.get('B-waits')!;
 assert.equal(robbyGateOpen(waiting,10,3),false);assert.ok(waiting.objects.some(o=>o.x===10&&o.y===2));
 assert.ok(b.stages.get('B-crosses-on-I')!.objects.some(o=>o.x===11&&o.y===5));
 assert.ok(b.g.objects.some(o=>o.x===10&&o.y===6));
});

test('58 uses the magnetic field and the rescued crate as the sphere’s final support',()=>{
 const {g,stages}=solve(57),s=stages.get('magnet-delivered')!;
 assert.ok(s.objects.some(o=>o.kind==='rock'&&o.x===11&&o.y===5));assert.ok(s.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===6));
 assert.equal(g.circuits!.find(c=>c.channel===3)!.gates.length,0);assert.equal(g.circuits!.find(c=>c.channel===1)!.plates.length,4);
});

test('59 opens the rescue access before blasting and preserves all seven final weights',()=>{
 const {g,stages,blasts}=solve(58);assert.equal(robbyGateOpen(stages.get('rescue-access')!,12,4),true);
 assert.ok(stages.get('rescued')!.objects.some(o=>o.x===9&&o.y===6));assert.equal(blasts,1);assert.equal(g.objects.length,7);
});

test('spatial titles and hints are fully localized, unique and backed by existing preview assets',async()=>{
 const {robbyPreviewIndex}=await import('../src/lib/robby-campaign-copy.ts'),{existsSync}=await import('node:fs');
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=50;i<60;i++){
   assert.ok(c.bodies[i].length>140);
   assert.ok(existsSync(new URL(`../public/images/robby-levels/level-${String(robbyPreviewIndex(i)+1).padStart(2,'0')}.webp`,import.meta.url)));
  }
 }
 for(let i=50;i<60;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).bodies[i])).size,4);
});

test('new room plans are not mirrored copies; only the declared final relay reprise shares its core',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+50));
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
  if(i===3&&j===9)continue; // 60 deliberately revisits 54 with different prerequisite circuits and an enclosed reverse exit.
  for(const mx of [false,true])for(const my of [false,true]){
   let d=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))d++;
   assert.ok(d>=24,`repeated room plan ${i+51}/${j+51}: ${d}; structural guard, not a difficulty rating`);
  }
 }
});

test('the sealed receiving hall and blast yard cannot finish without their bomb',()=>{
 for(const level of [50,58]){
  const g=newRobby(robbyLevelRows(level));g.objects=g.objects.filter(o=>o.kind!=='bomb');assert.equal(robbyHasPossibleRoute(g),false);
 }
});

test('59: an early real bomb delivery destroys the unsaved resident and is recognized as blocked',()=>{
 const g=newRobby(robbyLevelRows(58));
 const walk=(tx:number,ty:number)=>{
  for(let tries=0;(g.player.x!==tx||g.player.y!==ty)&&tries<100;tries++){
   const q=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<q.length;i++){
    const p=q[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===tx&&p.y===ty){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const x=p.x+dx,y=p.y+dy,t=robbyTile(g,x,y),target=x===tx&&y===ty;
     if(['wall','brick','magnet','exit'].includes(t)||!target&&t==='fragile'||t==='gate'&&!robbyGateOpen(g,x,y)||g.objects.some(o=>o.x===x&&(o.y===y||!target&&o.y===y-1)))continue;
     const to=robbyTransportTarget(g,x,y)??{x,y};q.push({...to,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length);stepRobby(g,path[0]);
  }
  assert.deepEqual(g.player,{x:tx,y:ty});
 };
 assert.equal(robbyHasPossibleRoute(g),true);walk(3,2);stepRobby(g,'right');
 for(let i=0;i<70;i++)stepRobby(g);
 assert.equal(g.phase,'playing');assert.equal(g.objects.filter(o=>o.kind==='crate').length,6);
 assert.equal(g.objects.some(o=>o.kind==='bomb'),false);assert.equal(robbyTile(g,12,5),'brick');assert.equal(robbyHasPossibleRoute(g),false);
});

test('51: digging away the delivered I foundation is an actual detected failure, not a forced death',()=>{
 const {g,go,safeSupports}=solve(50,0,false,false,true);safeSupports.delete('5,5');go(4,5);go(5,5,false);stepRobby(g,'left');
 for(let i=0;i<30;i++)stepRobby(g);
 assert.equal(g.phase,'playing');assert.ok(g.objects.some(o=>o.x===5&&o.y===5));assert.equal(robbyHasPossibleRoute(g),false);
});
