import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {newRobby,robbyLevelRows,robbySnapshot,robbyTile,stepRobby,ROBBY_DELTAS} from '../src/lib/robby-engine.ts';
import {robbyHeartRows} from '../src/lib/robby-heart-levels.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCampaignCopy,robbyPreviewIndex} from '../src/lib/robby-campaign-copy.ts';
import {solveHeart,heartWalkingArea} from './robby-heart-fixture.ts';
const solved=new Map<number,ReturnType<typeof solveHeart>>();
const plateCounts=[16,15,16,16,15,15,16,16,17,17];
for(let i=90;i<100;i++)test(`heart ${i+1}: complete real-input solution and indispensable final supplies`,()=>{
 const s=solveHeart(i);solved.set(i,s);
 assert.ok(s.mown>0);assert.ok(s.mowerStops>0,'helpers perform actual freight/demolition work');
 assert.ok(s.cargoWarps>=2);assert.ok(s.laserDeliveries.size>=1,'laser timing is part of freight handling');
 assert.equal(s.blasts,[97,98].includes(i)?1:0);
 const finish=robbySnapshot(s.g);finish.phase='playing';finish.player={...newRobby(robbyLevelRows(i)).player};
 for(const c of finish.circuits??[])if(c.plates.length)assert.equal(robbyCircuitInputs(finish,c.channel).powered,true);
 for(const o of finish.objects){
  if(!finish.circuits?.some(c=>c.plates.some(p=>p.x===o.x&&p.y===o.y)))continue;
  const copy=robbySnapshot(finish);copy.objects=copy.objects.filter(w=>w.id!==o.id);
  assert.equal(heartWalkingArea(copy).has(copy.tiles.indexOf('exit')),false,`unnecessary final weight ${i+1} at ${o.x},${o.y}`);
 }
 if(finish.mowers?.length){const copy=robbySnapshot(finish);copy.mowers=[];assert.equal(heartWalkingArea(copy).has(copy.tiles.indexOf('exit')),false,'the pinned helper is an indispensable input');}
});
for(let i=90;i<100;i++)test(`heart ${i+1}: patient exploration after a late arrival`,()=>{solveHeart(i,1500,true);});
for(let i=90;i<100;i++)test(`heart ${i+1}: shifted helper and laser phases`,()=>{for(const delay of i===92?Array.from({length:48},(_,n)=>n):[7,24,47])solveHeart(i,delay);});

test('chapter ten has authored boards, functional gates and no isolated floor or exit bypass',()=>{
 for(const invalid of [89,100,90.5,NaN])assert.throws(()=>robbyHeartRows(invalid));
 for(let i=90;i<100;i++){
  const rows=robbyHeartRows(i),g=newRobby(rows);
  assert.deepEqual(rows,robbyLevelRows(i));assert.equal(g.width,16);assert.equal(g.height,11);assert.equal(g.total,8);
  assert.equal(g.circuits!.reduce((n,c)=>n+c.plates.length,0),plateCounts[i-90]);
  assert.equal(g.mowers?.length,[2,2,1,2,1,2,2,2,2,2][i-90]);assert.ok(g.barriers!.length>=3);
  assert.equal(robbyHasPossibleRoute(g),true);
  for(const c of g.circuits??[])for(const gate of c.gates)assert.ok(Object.values(ROBBY_DELTAS).filter(([dx,dy])=>robbyTile(g,gate.x+dx,gate.y+dy)!=='wall').length>=2,`walled-in gate ${i+1}`);
  const open=robbySnapshot(g);open.tiles=open.tiles.map(t=>t==='brick'?'empty':t);
  const area=heartWalkingArea(open,0);
  for(const m of g.mowers??[])for(const id of heartWalkingArea({...open,player:{x:m.x,y:m.y}},0))area.add(id);
  for(let id=0;id<g.tiles.length;id++)if(!['wall','magnet'].includes(g.tiles[id]))assert.ok(area.has(id),`isolated floor ${i+1}: ${id%16},${Math.floor(id/16)}`);
  for(const c of g.circuits??[])if(c.plates.length)assert.equal(heartWalkingArea(open,c.channel).has(g.tiles.indexOf('exit')),false,`exit bypass of ${c.channel} in ${i+1}`);
  const detached=robbyHeartRows(i);detached[1]='changed';assert.deepEqual(robbyHeartRows(i),rows);
 }
});
test('final chapter copy and local previews exist in all four languages',()=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCampaignCopy(lang);assert.equal(c.titles.length,100);assert.equal(new Set(c.titles).size,100);
  for(let i=90;i<100;i++){assert.ok(c.bodies[i].length>180);assert.ok(existsSync(new URL(`../public/images/robby-levels/level-${String(robbyPreviewIndex(i)+1).padStart(2,'0')}.webp`,import.meta.url)));}
 }
 for(let i=90;i<100;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).bodies[i])).size,4);
});
test('nine room skeletons alternate; the finale deliberately expands the first relay',()=>{
 const boards=Array.from({length:10},(_,i)=>robbyLevelRows(i+90));
 for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){
  if(i===0&&j===9)continue;
  for(const mx of [false,true])for(const my of [false,true]){
   let differences=0;for(let y=1;y<10;y++)for(let x=1;x<15;x++)if((boards[i][y][x]==='#')!==(boards[j][my?10-y:y][mx?15-x:x]==='#'))differences++;
   assert.ok(differences>=20,`repeated room skeleton ${i+91}/${j+91}; not a difficulty score`);
  }
 }
});
const at=(i:number,sx:number,sy:number,tx:number,ty:number)=>{
 const s=solved.get(i)??solveHeart(i),o=newRobby(robbyLevelRows(i)).objects.find(o=>o.x===sx&&o.y===sy);assert.ok(o);
 assert.ok(s.g.objects.some(w=>w.id===o.id&&w.x===tx&&w.y===ty),`${i+1}: freight ${sx},${sy} must supply ${tx},${ty}`);return s;
};
test('opposed B deliveries replace the resident and raise the next unloading height',()=>{
 const s=at(91,11,1,5,5);at(91,5,1,11,7);
 assert.ok(s.freightTrips.some(t=>t.from.x===11&&t.from.y===6&&t.to.x===5&&t.to.y===4));
 assert.ok(s.freightTrips.some(t=>t.from.x===5&&t.from.y===4&&t.to.x===11&&t.to.y===6));
});
test('magnetic runway freight takes the foundation; the sphere supplies the upper plate',()=>{
 at(94,8,1,4,6);at(94,6,2,4,5);at(94,4,1,10,3);
});
test('the four-load depot needs both its buried foundation and refilled start plate',()=>{
 const s=at(97,7,2,10,4);at(97,7,1,10,3);at(97,8,1,2,9);
 assert.equal(s.freightTrips.filter(t=>t.from.x===6&&t.from.y===2).length,4);
 const check={...robbySnapshot(s.g),events:[]};check.phase='playing';check.player={...newRobby(robbyLevelRows(97)).player};check.objects=check.objects.filter(o=>o.x!==10||o.y!==4);
 for(let n=0;n<8;n++)stepRobby(check);
 assert.equal(robbyCircuitInputs(check,1).powered,false,'the upper weight cannot float above a removed foundation');
});
test('the final inspection consignment becomes the foundation, not a spare weight',()=>{
 const s=at(99,10,6,7,5);at(99,8,3,7,4);at(99,7,1,7,3);at(99,6,8,5,9);
 assert.equal(s.freightTrips.filter(t=>t.from.x===6&&t.from.y===3).length,4);
 assert.equal(s.freightTrips.filter(t=>t.from.x===11&&t.from.y===7).length,1);
 assert.equal(s.freightTrips.filter(t=>t.from.x===12&&t.from.y===7).length,4);
});
