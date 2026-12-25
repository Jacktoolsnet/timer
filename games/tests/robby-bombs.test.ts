import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbyLevelRows,robbyTile,robbySnapshot,ROBBY_LEVEL_COUNT,ROBBY_BOMB_FUSE,type Direction,type RobbyGame} from '../src/lib/robby-engine.ts';
const wait=(s:RobbyGame,n:number)=>{for(let i=0;i<n;i++)stepRobby(s);};

test('stationary bombs stay inert; horizontal pushes work, and armed bombs cannot be pushed',()=>{
 const s=newRobby(['########','#RD..mE#','########']);wait(s,30);assert.equal(s.objects[0].fuse,undefined);
 stepRobby(s,'right');assert.equal(s.objects[0].x,3);assert.equal(s.objects[0].fuse,undefined);
 s.objects[0].fuse=ROBBY_BOMB_FUSE;stepRobby(s,'right');assert.equal(s.objects[0].x,3);assert.equal(s.player.x,2);
});
test('falling bombs arm only on impact and grant a complete escape countdown',()=>{
 const s=newRobby(['########','#..D...#','#......#','#.###..#','#R...E.#','########']);
 stepRobby(s);assert.equal(s.objects[0].y,2);assert.equal(s.objects[0].fuse,undefined);
 stepRobby(s);assert.equal(s.objects[0].fuse,ROBBY_BOMB_FUSE);assert.ok(s.events.some(e=>e.kind==='arm'));
 wait(s,ROBBY_BOMB_FUSE-1);assert.equal(s.objects.length,1);stepRobby(s);assert.equal(s.objects.length,0);assert.equal(s.phase,'playing');
});
for(const side of [-1,1])test(`bomb rolls ${side<0?'left':'right'} before falling and does not detonate during the roll`,()=>{
 const s=newRobby(side<0?['########','#..Dm..#','#..#m..#','#R...E.#','########']:['########','#..D...#','#.m#...#','#R...E.#','########']);
 stepRobby(s);assert.equal(s.objects[0].x,3+side);assert.equal(s.objects[0].y,1);assert.equal(s.objects[0].fuse,undefined);
 stepRobby(s);assert.equal(s.objects[0].y,2);assert.equal(s.objects[0].fuse,undefined);
});
test('blast clears only the local 3×3 area, preserves hearts, portal, solid walls and outer boundary',()=>{
 const s=newRobby(['#########','#RXhEmmm#','#mXD#mmm#','#mmOmmBm#','#########']);const bomb=s.objects.find(o=>o.kind==='bomb')!;bomb.fuse=1;
 stepRobby(s);assert.equal(robbyTile(s,2,2),'empty');assert.equal(robbyTile(s,2,1),'empty');assert.equal(robbyTile(s,3,1),'heart');
 assert.equal(robbyTile(s,4,2),'wall');assert.equal(robbyTile(s,4,1),'exit');assert.equal(robbyTile(s,5,2),'moss');
 assert.ok(!s.objects.some(o=>o.kind==='rock'));assert.ok(s.objects.some(o=>o.kind==='balloon'));
 for(let x=0;x<s.width;x++){assert.equal(robbyTile(s,x,0),'wall');assert.equal(robbyTile(s,x,s.height-1),'wall');}
 assert.equal(s.total,1);assert.equal(s.phase,'playing');
});
test('neighboring bombs chain exactly once and blast damage is terminal',()=>{
 const s=newRobby(['#########','#R......#','#.DDD...#','#.....E.#','#########']);s.objects[0].fuse=1;
 stepRobby(s);assert.equal(s.events.filter(e=>e.kind==='explode').length,3);assert.equal(s.objects.length,0);assert.equal(s.phase,'lost');assert.equal(s.death,'blast');
 const before=robbySnapshot(s);stepRobby(s,'left');assert.deepEqual(robbySnapshot(s),before);
});
test('the last fuse tick still allows stepping out of the danger zone',()=>{
 const s=newRobby(['########','#......#','#.D.R.E#','########']);s.objects[0].fuse=1;s.player={x:3,y:2};stepRobby(s,'right');assert.equal(s.phase,'playing');
});
test('prototype bomb workshop is sealed before the blast, stays overgrown, and can be completed with all eight hearts',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);assert.throws(()=>robbyLevelRows(ROBBY_LEVEL_COUNT));const s=newRobby(robbyPrototypeRows(1));assert.equal(s.total,8);
 const connected=()=>{const open=[{...s.player}],seen=new Set<string>();while(open.length){const p=open.pop()!,key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const x=p.x+dx,y=p.y+dy,t=robbyTile(s,x,y);if(t!=='wall'&&t!=='brick'&&!seen.has(x+','+y))open.push({x,y});}}return seen;};
 assert.equal(connected().has('14,1'),false);
 const go=(x:number,y:number,settle=true)=>{while(s.player.x!==x||s.player.y!==y){const d:Direction=s.player.x<x?'right':s.player.x>x?'left':s.player.y<y?'down':'up';const old=s.moves;stepRobby(s,d);assert.ok(s.moves>old,`blocked heading to ${x},${y}`);if(settle)wait(s,12);assert.notEqual(s.phase,'lost');assert.equal(robbyHasPossibleRoute(s),true,'solution must not trigger the blocked menu');}};
 go(3,7);go(2,7);go(2,2);go(3,2);go(3,4);go(5,4);go(6,4,false);go(4,4,false);wait(s,ROBBY_BOMB_FUSE+3);
 assert.equal(robbyTile(s,7,4),'empty');assert.equal(connected().has('14,1'),true);
 go(4,7);go(2,7);go(2,8);go(3,8);go(3,4);go(12,4);go(12,2);go(10,2);go(12,2);go(12,4);go(13,4);go(13,6);go(10,6);go(11,6);go(11,8);go(9,8);go(9,9);go(13,9);go(13,8);go(14,8);go(14,1);
 assert.equal(s.hearts,8);assert.equal(s.phase,'won');
});

test('a falling stone can ignite a stationary bomb without resetting an already running fuse',()=>{
 const s=newRobby(['#######','#..O..#','#.....#','#..D..#','#mm#mm#','#R..E.#','#######']);
 stepRobby(s);const bomb=s.objects.find(o=>o.kind==='bomb')!;assert.equal(bomb.fuse,undefined);
 stepRobby(s);assert.equal(bomb.fuse,ROBBY_BOMB_FUSE);assert.ok(s.events.some(e=>e.kind==='arm'));
 stepRobby(s);assert.equal(bomb.fuse,ROBBY_BOMB_FUSE-1);
});

test('digging below a bomb grants the stone escape tick, then immediately explodes on Robby',()=>{
 const s=newRobby(['#######','#..D..#','#.Rm..#','#..#E.#','#######']);
 stepRobby(s,'right');assert.equal(s.phase,'playing');assert.equal(s.objects[0].moving,true);assert.equal(s.objects[0].fuse,undefined);
 stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'blast');assert.equal(s.objects.length,0);
 assert.deepEqual(s.blasts,[{x:3,y:2,tick:2}]);assert.equal(s.events.filter(e=>e.kind==='explode').length,1);assert.ok(!s.events.some(e=>e.kind==='arm'));
 const before=robbySnapshot(s);stepRobby(s,'left');assert.deepEqual(robbySnapshot(s),before);
});
test('an already falling bomb detonates on contact without another warning or fuse',()=>{
 const s=newRobby(['#######','#..D..#','#.....#','#..R.E#','#######']);
 stepRobby(s);assert.equal(s.objects[0].y,2);stepRobby(s);
 assert.equal(s.phase,'lost');assert.equal(s.death,'blast');assert.deepEqual(s.blasts,[{x:3,y:3,tick:2}]);assert.equal(s.objects.length,0);
});
test('escaping beneath a bomb lets it fall and retain its full ground-impact countdown',()=>{
 const s=newRobby(['#######','#..D..#','#.Rm..#','#.###E#','#######']);
 stepRobby(s,'right');stepRobby(s,'left');assert.equal(s.phase,'playing');assert.equal(s.objects[0].y,2);assert.equal(s.objects[0].fuse,undefined);
 stepRobby(s,'left');assert.equal(s.objects[0].fuse,ROBBY_BOMB_FUSE);wait(s,ROBBY_BOMB_FUSE);
 assert.equal(s.phase,'playing');assert.equal(s.objects.length,0);
});
for(const side of [-1,1])test(`bomb rolling ${side<0?'left':'right'} above Robby uses the same escape tick as stones`,()=>{
 const s=newRobby(side<0?['#######','#..Dm.#','#.R#m.#','#...E.#','#######']:['#######','#.mD..#','#.m#R.#','#...E.#','#######']);
 stepRobby(s);assert.equal(s.objects[0].x,3+side);assert.equal(s.objects[0].moving,false);
 stepRobby(s);assert.equal(s.phase,'playing');stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'blast');
});
test('a direct hit chains neighboring bombs and uses the same terrain protections as timed blasts',()=>{
 const s=newRobby(['########','#..D...#','#..RDhE#','#..X#..#','########']);s.objects[0].moving=true;
 stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'blast');assert.equal(s.events.filter(e=>e.kind==='explode').length,2);
 assert.equal(s.objects.length,0);assert.equal(robbyTile(s,3,3),'empty');assert.equal(robbyTile(s,4,3),'wall');assert.equal(robbyTile(s,5,2),'heart');assert.equal(robbyTile(s,6,2),'exit');
});

for(const mirrored of [false,true])test(`bomb keeps falling and rolling over consecutive edges (${mirrored?'right':'left'}) like a stone`,()=>{
 let rows=['#########','#R.D....#','#...m...#','#..#....#','#.##....#','#.......#','#.....E.#','#########'];
 if(mirrored)rows=rows.map(row=>[...row].reverse().join(''));
 const bomb=newRobby(rows),stone=newRobby(rows.map(row=>row.replace('D','O')));
 for(let tick=0;tick<7;tick++){
  stepRobby(bomb);stepRobby(stone);assert.equal(bomb.phase,'playing');
  assert.deepEqual([bomb.objects[0].x,bomb.objects[0].y,bomb.objects[0].moving],[stone.objects[0].x,stone.objects[0].y,stone.objects[0].moving]);
  assert.equal(bomb.objects[0].fuse,undefined,'a free edge must not start a fuse');
 }
 stepRobby(bomb);assert.equal(bomb.objects[0].fuse,ROBBY_BOMB_FUSE);assert.equal(bomb.objects[0].y,6);
});

test('an armed bomb follows newly opened paths without resetting its running fuse',()=>{
 const s=newRobby(['########','#R.....#','#..D...#','#..m...#','#......#','#....E.#','########']);
 const bomb=s.objects[0];bomb.fuse=10;
 s.tiles[3*s.width+3]='empty';
 stepRobby(s);assert.equal(bomb.y,3);assert.equal(bomb.fuse,9);
 stepRobby(s);assert.equal(bomb.y,4);assert.equal(bomb.fuse,8);
 stepRobby(s);assert.equal(bomb.y,5);assert.equal(bomb.fuse,7);
 stepRobby(s);assert.equal(bomb.y,5);assert.equal(bomb.fuse,6);assert.equal(bomb.moving,false);
 assert.ok(!s.events.some(e=>e.kind==='arm'));
});
test('an armed bomb can roll off a newly opened edge and still explode on Robby',()=>{
 const s=newRobby(['#######','#..D..#','#.R#m.#','#...E.#','#######']);
 s.objects[0].fuse=10;
 stepRobby(s);assert.equal(s.objects[0].x,2);assert.equal(s.objects[0].fuse,9);
 stepRobby(s);assert.equal(s.phase,'playing');stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'blast');
});
