import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,robbySnapshot,robbyTile,stepRobby,ROBBY_DELTAS} from '../src/lib/robby-engine.ts';
import {robbyGardenRows} from '../src/lib/robby-garden-levels.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy,robbyPreviewIndex} from '../src/lib/robby-campaign-copy.ts';
import {existsSync} from 'node:fs';
import {solveGarden,gardenWalkingArea} from './robby-garden-fixture.ts';
const solved=new Map<number,ReturnType<typeof solveGarden>>();
for(let i=70;i<80;i++)test(`garden ${i+1}: real-input solution`,()=>{
 const s=solveGarden(i);solved.set(i,s);
 assert.ok(s.mown>0,'autonomous helpers actually clear moss');assert.ok(s.mowerStops>0,'freight/demolition stops the shaft helper');
 assert.ok(s.cargoWarps>=2,'portal freight is part of every solution');
 assert.ok(s.laserDeliveries.size>=2,'multiple lasers serve actual freight handovers');
 assert.equal(s.blasts,[74,78].includes(i)?1:0);
 const finish=robbySnapshot(s.g);finish.phase='playing';finish.player={...newRobby(robbyLevelRows(i)).player};
 for(const c of finish.circuits??[])if(c.plates.length)assert.equal(robbyCircuitInputs(finish,c.channel).powered,true);
 for(const o of finish.objects){
  if(!finish.circuits?.some(c=>c.plates.some(p=>p.x===o.x&&p.y===o.y)))continue;
  const copy=robbySnapshot(finish);copy.objects=copy.objects.filter(w=>w.id!==o.id);
  assert.equal(gardenWalkingArea(copy).has(copy.tiles.indexOf('exit')),false,`unnecessary final weight ${i+1} at ${o.x},${o.y}`);
 }
 if(finish.mowers?.length){const copy=robbySnapshot(finish);copy.mowers=[];assert.equal(gardenWalkingArea(copy).has(copy.tiles.indexOf('exit')),false,'the pinned helper is needed');}
});
for(let i=70;i<80;i++)test(`garden ${i+1}: patient play and late arrival`,()=>{solveGarden(i,1500,true);});
for(let i=70;i<80;i++)test(`garden ${i+1}: shifted laser and helper phases`,()=>{for(const delay of [7,24,47])solveGarden(i,delay);});

test('chapter eight preserves eleven inputs, then twelve, with functional gates and autonomous work',()=>{
 assert.throws(()=>robbyGardenRows(69));assert.throws(()=>robbyGardenRows(80));assert.throws(()=>robbyGardenRows(70.5));
 for(let i=70;i<80;i++){
  const rows=robbyGardenRows(i),g=newRobby(rows);
  assert.deepEqual(rows,robbyLevelRows(i));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.circuits!.reduce((n,c)=>n+c.plates.length,0),i>=78?12:11);
  assert.equal(g.mowers?.length,[2,1,2,2,2,1,2,2,2,2][i-70]);
  assert.ok(g.barriers!.length>=4);assert.equal(robbyHasPossibleRoute(g),true);
  for(const c of g.circuits??[])for(const gate of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,gate.x+dx,gate.y+dy)!=='wall').length>=2,`walled-in gate ${i+1}`);
  const open=robbySnapshot(g);open.tiles=open.tiles.map(t=>t==='brick'?'empty':t);
  const area=gardenWalkingArea(open,0);
  for(const m of g.mowers??[])for(const id of gardenWalkingArea({...open,player:{x:m.x,y:m.y}},0))area.add(id);
  for(let id=0;id<g.tiles.length;id++)if(!['wall','magnet'].includes(g.tiles[id]))assert.ok(area.has(id),`isolated floor ${i+1}: ${id%16},${Math.floor(id/16)}`);
  for(const c of g.circuits??[])if(c.plates.length)assert.equal(gardenWalkingArea(open,c.channel).has(g.tiles.indexOf('exit')),false,`exit bypass of ${c.channel} in ${i+1}`);
  const detached=robbyGardenRows(i);detached[1]='changed';assert.deepEqual(robbyGardenRows(i),rows,'callers cannot mutate the campaign');
 }
});
test('garden copy and themed previews exist in all four languages',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=70;i<80;i++){assert.ok(c.bodies[i].length>180);assert.ok(existsSync(new URL(`../public/images/robby-levels/level-${String(robbyPreviewIndex(i)+1).padStart(2,'0')}.webp`,import.meta.url)));}
 }
 for(let i=70;i<80;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).bodies[i])).size,4);
});
test('different room plans separate the garden jobs; the finale deliberately reprises the first relay',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+70));
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
  if(i===0&&j===9)continue;
  for(const mx of [false,true])for(const my of [false,true]){
   let differences=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))differences++;
   assert.ok(differences>=20,`repeated room plan ${i+71}/${j+71}; not a difficulty score`);
  }
 }
});
test('the finale adds a fourth A/B freight rather than a decorative upper source',()=>{
 const entry=solved.get(70)??solveGarden(70),finale=solved.get(79)??solveGarden(79);
 for(const [s,n] of [[entry,3],[finale,4]] as const){
  assert.equal(s.freightTrips.filter(t=>t.from.x===6&&t.from.y===3).length,n);
  assert.equal(s.freightTrips.filter(t=>t.from.x===12&&t.from.y===7).length,n);
 }
 assert.ok(finale.g.objects.some(o=>o.x===8&&o.y===3));
});

test('garden helpers remain permanent inputs only with their delivered blocking crate',()=>{
 for(const [i,x,y,bx,by] of [[70,10,9,9,9],[73,9,4,8,4],[77,8,4,9,4],[78,6,3,5,3],[79,10,9,9,9]]){
  const {g}=solved.get(i)??solveGarden(i),circuit=g.circuits!.find(c=>c.plates.some(p=>p.x===x&&p.y===y))!;
  assert.ok(g.mowers?.some(m=>m.x===x&&m.y===y));assert.ok(g.objects.some(o=>o.x===bx&&o.y===by));
  for(const remove of [false,true]){
   const check={...robbySnapshot(g),phase:'playing' as const,events:[]};check.player={...newRobby(robbyLevelRows(i)).player};
   if(remove)check.objects=check.objects.filter(o=>o.x!==bx||o.y!==by);
   let lostSupply=false;for(let tick=0;tick<300;tick++){stepRobby(check);lostSupply ||= !robbyCircuitInputs(check,circuit.channel).powered;}
   assert.equal(lostSupply,remove,`helper retention in ${i+1}`);
  }
 }
});
test('the triple stack has three distinct destinations and the fourth relay freight really supplies I',()=>{
 const s=solved.get(78)??solveGarden(78),initial=newRobby(robbyLevelRows(78));
 for(const [sy,tx,ty] of [[7,7,9],[6,7,8],[5,5,7]]){
  const source=initial.objects.find(o=>o.x===6&&o.y===sy)!;
  assert.ok(s.g.objects.some(o=>o.id===source.id&&o.x===tx&&o.y===ty));
 }
 const final=solved.get(79)??solveGarden(79),start=newRobby(robbyLevelRows(79)),fourth=start.objects.find(o=>o.x===6&&o.y===1)!;
 assert.ok(final.g.objects.some(o=>o.id===fourth.id&&o.x===8&&o.y===3));
});
