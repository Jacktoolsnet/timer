import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {newRobby,robbyLevelRows,robbySnapshot,robbyTile,stepRobby,ROBBY_DELTAS} from '../src/lib/robby-engine.ts';
import {robbyChainRows} from '../src/lib/robby-chain-levels.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy,robbyPreviewIndex} from '../src/lib/robby-campaign-copy.ts';
import {solveChain,chainWalkingArea} from './robby-chain-fixture.ts';
const solved=new Map<number,ReturnType<typeof solveChain>>();
const plateCounts=[14,13,13,13,13,13,13,14,15,15];
for(let i=80;i<90;i++)test(`chain ${i+1}: complete real-input solution and indispensable final supplies`,()=>{
 const s=solveChain(i);solved.set(i,s);
 assert.ok(s.mown>0);assert.ok(s.mowerStops>0,'helpers perform actual freight/demolition work');
 assert.ok(s.cargoWarps>=2);assert.ok(s.laserDeliveries.size>=2,'multiple lasers serve freight handovers');
 assert.equal(s.blasts,[87,88].includes(i)?1:0);
 const finish=robbySnapshot(s.g);finish.phase='playing';finish.player={...newRobby(robbyLevelRows(i)).player};
 for(const c of finish.circuits??[])if(c.plates.length)assert.equal(robbyCircuitInputs(finish,c.channel).powered,true);
 for(const o of finish.objects){
  if(!finish.circuits?.some(c=>c.plates.some(p=>p.x===o.x&&p.y===o.y)))continue;
  const copy=robbySnapshot(finish);copy.objects=copy.objects.filter(w=>w.id!==o.id);
  assert.equal(chainWalkingArea(copy).has(copy.tiles.indexOf('exit')),false,`unnecessary final weight ${i+1} at ${o.x},${o.y}`);
 }
 if(finish.mowers?.length){const copy=robbySnapshot(finish);copy.mowers=[];assert.equal(chainWalkingArea(copy).has(copy.tiles.indexOf('exit')),false,'the pinned helper is an indispensable input');}
});
for(let i=80;i<90;i++)test(`chain ${i+1}: patient exploration after a late arrival`,()=>{solveChain(i,1500,true);});
for(let i=80;i<90;i++)test(`chain ${i+1}: shifted helper and laser phases`,()=>{for(const delay of i===82?Array.from({length:48},(_,n)=>n):[7,24,47])solveChain(i,delay);});

test('chapter nine has authored boards, functional gates and no isolated floor or exit bypass',()=>{
 assert.throws(()=>robbyChainRows(79));assert.throws(()=>robbyChainRows(90));assert.throws(()=>robbyChainRows(80.5));
 for(let i=80;i<90;i++){
  const rows=robbyChainRows(i),g=newRobby(rows);
  assert.deepEqual(rows,robbyLevelRows(i));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.circuits!.reduce((n,c)=>n+c.plates.length,0),plateCounts[i-80]);
  assert.equal(g.mowers?.length,[2,2,1,2,1,2,2,2,2,2][i-80]);assert.ok(g.barriers!.length>=3);
  assert.equal(robbyHasPossibleRoute(g),true);
  for(const c of g.circuits??[])for(const gate of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,gate.x+dx,gate.y+dy)!=='wall').length>=2,`walled-in gate ${i+1}`);
  const open=robbySnapshot(g);open.tiles=open.tiles.map(t=>t==='brick'?'empty':t);
  const area=chainWalkingArea(open,0);
  for(const m of g.mowers??[])for(const id of chainWalkingArea({...open,player:{x:m.x,y:m.y}},0))area.add(id);
  for(let id=0;id<g.tiles.length;id++)if(!['wall','magnet'].includes(g.tiles[id]))assert.ok(area.has(id),`isolated floor ${i+1}: ${id%16},${Math.floor(id/16)}`);
  for(const c of g.circuits??[])if(c.plates.length)assert.equal(chainWalkingArea(open,c.channel).has(g.tiles.indexOf('exit')),false,`exit bypass of ${c.channel} in ${i+1}`);
  const detached=robbyChainRows(i);detached[1]='changed';assert.deepEqual(robbyChainRows(i),rows);
 }
});
test('chain copy and previews exist in all four languages without replacing chapter ten',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=80;i<90;i++){assert.ok(c.bodies[i].length>180);assert.ok(existsSync(new URL(`../public/images/robby-levels/level-${String(robbyPreviewIndex(i)+1).padStart(2,'0')}.webp`,import.meta.url)));}
 }
 for(let i=80;i<90;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).bodies[i])).size,4);
});
test('nine room skeletons alternate; the finale deliberately expands the first relay',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+80));
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
  if(i===0&&j===9)continue;
  for(const mx of [false,true])for(const my of [false,true]){
   let differences=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))differences++;
   assert.ok(differences>=20,`repeated room skeleton ${i+81}/${j+81}; not a difficulty score`);
  }
 }
});
test('the entry and finale retain all four A/B transfers and use both late caps',()=>{
 for(const i of [80,89]){
  const s=solved.get(i)??solveChain(i),start=newRobby(robbyLevelRows(i));
  assert.equal(s.freightTrips.filter(t=>t.from.x===6&&t.from.y===3).length,4);
  assert.equal(s.freightTrips.filter(t=>t.from.x===12&&t.from.y===7).length,4);
  for(const [sx,sy,tx,ty] of [[7,1,7,4],[10,1,9,2]]){
   const source=start.objects.find(o=>o.x===sx&&o.y===sy)!;
   assert.ok(s.g.objects.some(o=>o.id===source.id&&o.x===tx&&o.y===ty));
  }
 }
 const final=solved.get(89)??solveChain(89),start=newRobby(robbyLevelRows(89)),lower=start.objects.find(o=>o.x===4&&o.y===6)!;
 assert.ok(final.g.objects.some(o=>o.id===lower.id&&o.x===4&&o.y===9),'new early freight is the foundation, not a decorative reserve');
});
test('the occupied buffer is emptied, refilled by a different weight and complemented by a separate crown',()=>{
 const s=solved.get(88)??solveChain(88),initial=newRobby(robbyLevelRows(88));
 const resident=initial.objects.find(o=>o.x===6&&o.y===7)!,replacement=initial.objects.find(o=>o.x===6&&o.y===5)!,crown=initial.objects.find(o=>o.x===7&&o.y===5)!;
 assert.ok(s.g.objects.some(o=>o.id===resident.id&&o.x===7&&o.y===9));
 assert.ok(s.g.objects.some(o=>o.id===replacement.id&&o.x===6&&o.y===7));
 assert.ok(s.g.objects.some(o=>o.id===crown.id&&o.x===7&&o.y===7));
});
test('mobile plate helpers still require their delivered blocking crate',()=>{
 for(const [i,x,y,bx,by] of [[80,10,9,9,9],[81,9,4,8,4],[83,8,4,9,4],[88,6,3,5,3],[89,10,9,9,9]]){
  const {g}=solved.get(i)??solveChain(i),c=g.circuits!.find(c=>c.plates.some(p=>p.x===x&&p.y===y))!;
  for(const remove of [false,true]){
   const check={...robbySnapshot(g),phase:'playing' as const,events:[]};check.player={...newRobby(robbyLevelRows(i)).player};
   if(remove)check.objects=check.objects.filter(o=>o.x!==bx||o.y!==by);
   let lostSupply=false;for(let tick=0;tick<300;tick++){stepRobby(check);lostSupply ||= !robbyCircuitInputs(check,c.channel).powered;}
   assert.equal(lostSupply,remove,`helper retention in ${i+1}`);
  }
 }
});
