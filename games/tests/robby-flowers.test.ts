import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyLevelRows,ROBBY_LEVEL_COUNT,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyFlowerState,ROBBY_FLOWER_BUD_TICKS,ROBBY_FLOWER_BLOOM_TICKS,ROBBY_FLOWER_WILT_TICKS} from '../src/lib/robby-flowers.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
const advance=(s:ReturnType<typeof newRobby>,n:number)=>{for(let i=0;i<n;i++)stepRobby(s);};
const flower={id:0,x:2,y:1,opensAt:28};
test('flower phase boundaries are exact, generous and simulation-only',()=>{
 assert.equal(ROBBY_FLOWER_BUD_TICKS,28);assert.equal(ROBBY_FLOWER_BLOOM_TICKS,140);assert.equal(ROBBY_FLOWER_WILT_TICKS,56);
 for(const [tick,phase,points] of [[0,'bud',25],[27,'bud',25],[28,'bloom',100],[167,'bloom',100],[168,'wilt',25],[223,'wilt',25],[224,'gone',0]] as const){
  const a=robbyFlowerState(flower,tick);assert.equal(a.phase,phase);assert.equal(a.points,points);assert.ok(a.progress>=0&&a.progress<=1);
 }
 assert.equal(robbyFlowerState({...flower,collectedAt:1},2).points,0);assert.equal(robbyFlowerState({...flower,removedAt:1},2).points,0);
});
test('early/late flowers are moss-backed optional layers and deep copy every field',()=>{
 const s=newRobby(['########','#Rfg.hE#','########']);assert.equal(s.total,1);assert.deepEqual(s.flowers?.map(f=>f.opensAt),[28,84]);assert.equal(robbyTile(s,2,1),'moss');
 const c=robbySnapshot(s);c.flowers![0].collectedAt=9;c.flowers![0].points=100;assert.equal(s.flowers![0].collectedAt,undefined);assert.equal(s.score,0);
});
test('bud/bloom/wilt collection awards points once; hearts still give the normal base score',()=>{
 for(const [tick,bonus] of [[0,25],[27,100],[167,25],[223,0]]){
  const s=newRobby(['#######','#Rf.hE#','#######']);s.tick=tick;stepRobby(s,'right');assert.equal(s.score,bonus);assert.equal(s.hearts,0);
  stepRobby(s,'left');stepRobby(s,'right');assert.equal(s.score,bonus);
  stepRobby(s,'right');stepRobby(s,'right');assert.equal(s.score,bonus+100);assert.equal(s.hearts,1);
 }
});
test('withering never clears moss/support or changes required hearts and route availability',()=>{
 const s=newRobby(['########','#R.O.hE#','#mmfmmm#','########']);advance(s,300);
 assert.equal(robbyTile(s,3,2),'moss');assert.equal(s.objects[0].y,1);assert.equal(s.total,1);assert.equal(s.score,0);assert.equal(s.phase,'playing');assert.equal(robbyHasPossibleRoute(s),true);
});
test('a belt can deliver Robby to a flower and only Robby gets its points',()=>{
 const s=newRobby(['########','#R>f.hE#','########']);stepRobby(s,'right');stepRobby(s);stepRobby(s);assert.equal(s.player.x,3);assert.equal(s.score,25);assert.equal(s.flowers![0].collectedAt,3);
});
test('mowing and explosions remove bonuses without points and never resurrect them',()=>{
 const s=newRobby(['########','#R...hE#','#.rf...#','########']);advance(s,7);assert.equal(s.flowers![0].removedAt,7);assert.equal(s.score,0);advance(s,100);assert.equal(robbyFlowerState(s.flowers![0],s.tick).phase,'removed');
 const q=newRobby(['########','#R...hE#','#..Df..#','########']);q.objects[0].fuse=1;stepRobby(q);assert.equal(q.flowers![0].removedAt,1);assert.equal(q.score,0);
});
test('cargo can crush an exposed flower layer without collecting it',()=>{
 const s=newRobby(['########','#R.O.hE#','#..f...#','########']);s.tiles[2*s.width+3]='empty';stepRobby(s);assert.equal(s.flowers![0].removedAt,1);assert.equal(s.score,0);
});
test('reading snapshots during pause does not age plants and restart restores their buds and score',()=>{
 const s=newRobby(['#######','#Rf.hE#','#######']);stepRobby(s,'right');const copy=robbySnapshot(s);
 for(let i=0;i<100;i++){robbyFlowerState(s.flowers![0],s.tick);robbySnapshot(s);}assert.deepEqual(robbySnapshot(s),copy);
 const fresh=newRobby(['#######','#Rf.hE#','#######']);assert.equal(fresh.score,0);assert.equal(robbyFlowerState(fresh.flowers![0],fresh.tick).phase,'bud');
});
function solve(collect:boolean){
 const s=newRobby(robbyPrototypeRows(19)),plants=new Set(s.flowers!.map(f=>`${f.x},${f.y}`));
 const go=(tx:number,ty:number)=>{
  const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
  for(let i=0;i<queue.length;i++){
   const p=queue[i],key=`${p.x},${p.y}`;if(seen.has(key))continue;seen.add(key);if(p.x===tx&&p.y===ty){path=p.path;break;}
   for(const [direction,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
    const x=p.x+dx,y=p.y+dy,t=robbyTile(s,x,y);
    if(['wall','brick','magnet'].includes(t)||s.objects.some(o=>o.x===x&&o.y===y)||x===6&&y===4||x===11&&y===5||!collect&&plants.has(`${x},${y}`)||t==='exit'&&s.hearts!==s.total)continue;
    queue.push({x,y,path:[...p.path,direction]});
   }
  }
  assert.ok(path,`path ${tx},${ty}`);for(const d of path){stepRobby(s,d);assert.equal(s.phase==='lost',false);assert.equal(robbyHasPossibleRoute(s),true);}
 };
 if(collect)for(const f of s.flowers!)go(f.x,f.y);else advance(s,400);
 for(let i=0;i<s.tiles.length;i++)if(s.tiles[i]==='heart')go(i%s.width,Math.floor(i/s.width));go(14,1);assert.equal(s.phase,'won');return s;
}
test('the flower workshop is fully solvable after every flower has vanished and without visiting any flower cell',()=>{const s=solve(false);assert.equal(s.score,800);assert.equal(s.flowers!.filter(f=>f.collectedAt!==undefined).length,0);});
test('the same workshop has a complete six-flower, eight-heart bonus route',()=>{const s=solve(true);assert.equal(s.flowers!.filter(f=>f.collectedAt!==undefined).length,6);assert.equal(s.score,800+s.flowers!.reduce((sum,f)=>sum+(f.points??0),0));});
test('one hundred eight-heart workshops and all bonus UI strings are localized',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);for(let i=0;i<ROBBY_LEVEL_COUNT;i++){const s=newRobby(robbyLevelRows(i));assert.equal(s.total,8);assert.equal(robbyHasPossibleRoute(s),true);}
 for(const c of Object.values(robbyCopy)){assert.ok(c.points);assert.ok(c.flowers);assert.ok(c.levelSummary.includes('{points}'));assert.ok(c.level20Body);}
 assert.equal(new Set(Object.values(robbyCopy).map(c=>c.level20)).size,4);
});

test('portal arrival collects an exposed flower overlay once without consuming or changing the portal',()=>{
 const s=newRobby(['#########','#Rp..phE#','#########']);s.flowers=[{id:0,x:5,y:1,opensAt:28}];stepRobby(s,'right');
 assert.equal(s.player.x,5);assert.equal(s.score,25);assert.equal(robbyTile(s,5,1),'transport');assert.equal(s.flowers[0].collectedAt,1);stepRobby(s);assert.equal(s.score,25);
});
