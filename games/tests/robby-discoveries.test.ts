import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,ROBBY_DELTAS,type Direction,type RobbyGame} from '../src/lib/robby-engine.ts';
import {robbyFlowerState,ROBBY_SEED_GROW_TICKS,ROBBY_FLOWER_GROUP_POINTS} from '../src/lib/robby-flowers.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
const wait=(s:RobbyGame,n:number)=>{for(let i=0;i<n;i++)stepRobby(s);};
test('discoveries parse as optional moss overlays, with distinct kinds and group IDs',()=>{
 const s=newRobby(['###########','#RisejG.hE#','###########']);
 assert.equal(s.total,1);assert.deepEqual(s.flowers!.map(f=>f.kind??'flower'),['mushroom','seed','flower','flower','gold']);
 assert.deepEqual(s.flowers!.map(f=>f.group),[undefined,undefined,1,2,undefined]);
 for(const f of s.flowers!)assert.equal(robbyTile(s,f.x,f.y),'moss');
});
test('mushrooms require actual neighboring moss removal, not time or initial empty neighbors',()=>{
 const s=newRobby(['#######','#Ri..E#','#mmhmm#','#######']);wait(s,400);
 assert.equal(robbyFlowerState(s.flowers![0],s.tick).phase,'hidden');
 stepRobby(s,'right');assert.equal(s.score,0); // clearing its own tile does not reveal it
 stepRobby(s,'down');assert.equal(s.flowers![0].revealedAt,s.tick);
 assert.equal(robbyFlowerState(s.flowers![0],s.tick).points,150);
 stepRobby(s,'up');assert.equal(s.score,150);stepRobby(s);assert.equal(s.score,150);
});
test('a dug seed cannot be collected immediately and grows only with simulation ticks',()=>{
 const s=newRobby(['#######','#Rs.hE#','#######']);stepRobby(s,'right');const f=s.flowers![0];
 assert.equal(f.revealedAt,1);assert.equal(f.opensAt,1+ROBBY_SEED_GROW_TICKS);assert.equal(s.score,0);
 const copy=robbySnapshot(s);for(let i=0;i<100;i++)robbyFlowerState(f,s.tick);assert.deepEqual(robbySnapshot(s),copy);
 wait(s,ROBBY_SEED_GROW_TICKS-1);assert.equal(s.score,0);wait(s,1);assert.equal(s.score,100);
 wait(s,200);assert.equal(s.score,100);assert.equal(newRobby(['#######','#Rs.hE#','#######']).flowers![0].revealedAt,undefined);
});
test('mower first exposes a seed without destroying it; a subsequent visit removes the plant',()=>{
 const s=newRobby(['########','#rs..hE#','#Rmmmmm#','########']);wait(s,7);
 const f=s.flowers![0];assert.equal(f.revealedAt,7);assert.equal(f.removedAt,undefined);assert.equal(s.score,0);
 // Reposition a live mower for a deterministic later pass, independent of random navigation.
 s.mowers![0].x=1;s.mowers![0].direction='right';s.mowers![0].actions=0;s.tick=69;stepRobby(s);
 assert.equal(f.removedAt,70);assert.equal(s.score,0);
});
test('mower clearing neighboring moss reveals a mushroom',()=>{
 const s=newRobby(['########','#rm..hE#','#miRmmm#','########']);wait(s,7);
 assert.equal(s.flowers![0].revealedAt,7);assert.equal(s.score,0);
});
test('each complete group awards exactly one bonus; missing or removed members never count',()=>{
 const s=newRobby(['#########','#Reee.hE#','#########']);
 stepRobby(s,'right');stepRobby(s,'right');assert.equal(s.score,50);stepRobby(s,'right');
 assert.equal(s.score,75+ROBBY_FLOWER_GROUP_POINTS);assert.deepEqual(s.bonusGroups,[1]);assert.equal(s.events.filter(e=>e.kind==='flower-group').length,1);
 stepRobby(s,'left');stepRobby(s,'right');assert.equal(s.score,275);
 const c=robbySnapshot(s);c.bonusGroups!.push(2);c.flowers![0].group=9;assert.deepEqual(s.bonusGroups,[1]);assert.equal(s.flowers![0].group,1);
 const q=newRobby(['#########','#Reee.hE#','#########']);q.flowers![1].removedAt=0;
 stepRobby(q,'right');stepRobby(q,'right');stepRobby(q,'right');assert.equal(q.score,50);assert.equal(q.bonusGroups?.length??0,0);
});
test('gold has triple bloom lifetime and higher bud, bloom and fading value',()=>{
 const f={id:0,x:0,y:0,opensAt:28,kind:'gold' as const};
 for(const [tick,phase,value] of [[0,'bud',75],[28,'bloom',300],[447,'bloom',300],[448,'wilt',75],[503,'wilt',75],[504,'gone',0]] as const){
  assert.equal(robbyFlowerState(f,tick).phase,phase);assert.equal(robbyFlowerState(f,tick).points,value);
 }
});
test('cargo and explosions destroy unrevealed seeds without points or later revival',()=>{
 const s=newRobby(['#######','#RO.hE#','#msmmm#','#######']);s.tiles[2*s.width+2]='empty';wait(s,2);
 assert.ok(s.flowers![0].removedAt!==undefined);assert.equal(s.score,0);
 const b=newRobby(['########','#RDs.hE#','#mmmmmm#','########']);b.objects[0].fuse=1;stepRobby(b);
 assert.ok(b.flowers![0].removedAt!==undefined);wait(b,100);assert.equal(robbyFlowerState(b.flowers![0],b.tick).points,0);
});
// Complete playable routes, using only normal cardinal steps, not teleporting Robby.
function go(s:RobbyGame,x:number,y:number,avoid=new Set<string>()){
 for(let retry=0;retry<30;retry++){
  const queue=[{x:s.player.x,y:s.player.y,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
  for(let i=0;i<queue.length;i++){
   const n=queue[i];if(n.x===x&&n.y===y){path=n.path;break;}
   for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
    const px=n.x+dx,py=n.y+dy,key=`${px},${py}`,tile=robbyTile(s,px,py);
    if(seen.has(key)||avoid.has(key)||['wall','brick','magnet'].includes(tile)||tile==='exit'&&s.hearts!==s.total||s.mowers?.some(m=>m.x===px&&m.y===py))continue;
    seen.add(key);queue.push({x:px,y:py,path:[...n.path,d]});
   }
  }
  assert.ok(path,`route to ${x},${y}`);
  for(const d of path)stepRobby(s,d);
  assert.equal(s.phase,x===14&&y===1?'won':'playing');
  if(s.player.x===x&&s.player.y===y)return;
 }
 assert.fail('blocked by mower too long');
}
for(let level=20;level<24;level++){
 test(`workshop ${level+1}: complete without visiting any bonus tile, even after expiry`,()=>{
  const s=newRobby(robbyPrototypeRows(level)),avoid=new Set(s.flowers!.map(f=>`${f.x},${f.y}`));wait(s,600);
  for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++)if(robbyTile(s,x,y)==='heart')go(s,x,y,avoid);
  go(s,14,1,avoid);assert.equal(s.phase,'won');assert.equal(s.hearts,8);assert.equal(s.score,800);
 });
 test(`workshop ${level+1}: collect every bonus and all eight hearts`,()=>{
  const s=newRobby(robbyPrototypeRows(level));
  for(const f of s.flowers!){
   if(f.kind==='mushroom'){ // Expose from a safe, moss-backed neighboring cell.
    const neighbor=Object.values(ROBBY_DELTAS).map(([dx,dy])=>({x:f.x+dx,y:f.y+dy})).find(p=>robbyTile(s,p.x,p.y)==='moss');assert.ok(neighbor);go(s,neighbor.x,neighbor.y);
   }
   go(s,f.x,f.y);if(f.kind==='seed'&&f.collectedAt===undefined)wait(s,ROBBY_SEED_GROW_TICKS);
   assert.ok(f.collectedAt!==undefined,`bonus ${f.id}`);
  }
  for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++)if(robbyTile(s,x,y)==='heart')go(s,x,y);
  go(s,14,1);assert.equal(s.phase,'won');
  assert.equal(s.score,800+s.flowers!.reduce((n,f)=>n+f.points!,0)+(s.bonusGroups?.length??0)*200);
  assert.equal(robbyHasPossibleRoute(s),true);
 });
}
test('all new workshop titles and bonus rules are available in four languages',()=>{
 for(const c of Object.values(robbyCopy)){for(const n of [21,22,23,24]){assert.ok(c[`level${n}` as keyof typeof c]);assert.ok(c[`level${n}Body` as keyof typeof c]);}assert.ok(c.bonusRules.includes('200'));}
 assert.equal(new Set(Object.values(robbyCopy).map(c=>c.level24)).size,4);
});

test('two independent groups can complete once each; an expired member prevents only its group',()=>{
 const s=newRobby(['#############','#Reeejjj..hE#','#############']);
 for(let i=0;i<6;i++)stepRobby(s,'right');assert.equal(s.score,6*25+400);assert.deepEqual(s.bonusGroups,[1,2]);
 for(let i=0;i<5;i++)stepRobby(s,'left');for(let i=0;i<5;i++)stepRobby(s,'right');assert.equal(s.score,550);
 const q=newRobby(['#########','#Reee.hE#','#########']);q.tick=223;
 stepRobby(q,'right');stepRobby(q,'right');stepRobby(q,'right');assert.equal(q.score,0);assert.equal(q.bonusGroups?.length??0,0);
 // The missed group does not remove a mandatory heart or disable the exit.
 stepRobby(q,'right');stepRobby(q,'right');stepRobby(q,'right');assert.equal(q.phase,'won');assert.equal(q.score,100);
});
test('gold collection awards its current value only once and does not change heart requirements',()=>{
 for(const [tick,value] of [[0,75],[28,300],[448,75],[504,0]]){
  const s=newRobby(['#######','#RG.hE#','#######']);s.tick=tick;stepRobby(s,'right');assert.equal(s.score,value);assert.equal(s.hearts,0);
  stepRobby(s,'left');stepRobby(s,'right');assert.equal(s.score,value);
 }
});
test('mushrooms revealed just outside a blast survive; seeds within the blast never regrow',()=>{
 const s=newRobby(['#########','#RmsmmhE#','#mDmmmmm#','#mmmimmm#','#########']);s.objects[0].fuse=1;stepRobby(s);
 const seed=s.flowers!.find(f=>f.kind==='seed')!,mushroom=s.flowers!.find(f=>f.kind==='mushroom')!;
 // Mushroom at (4,3) is two columns from the bomb, but adjacent moss was blasted.
 assert.ok(mushroom.revealedAt!==undefined);assert.equal(mushroom.removedAt,undefined);assert.equal(robbyFlowerState(mushroom,s.tick).points,150);
 assert.ok(seed.removedAt!==undefined);assert.equal(robbyFlowerState(seed,s.tick).phase,'removed');
});
