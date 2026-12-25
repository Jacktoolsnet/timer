import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {robbyInterior} from '../src/lib/robby-board-view.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyLevelRows,type Direction} from '../src/lib/robby-engine.ts';
import {robbyConfirmationStore,ROBBY_ACK_KEY} from '../src/lib/robby-storage.ts';

test('prototype contains one cell-sized robot, eight cores, supported objects and an exit',()=>{
 const s=newRobby();assert.equal(s.total,8);assert.equal(s.width,16);assert.equal(s.height,11);
 const before=robbySnapshot(s);for(let i=0;i<30;i++)stepRobby(s);
 assert.deepEqual(s.objects,before.objects);assert.equal(s.moves,0);assert.deepEqual(s.player,before.player);
});
test('walking clears only the entered moss cell, while walls block the robot',()=>{
 const s=newRobby(['######','#Rm.E#','######']);stepRobby(s,'right');assert.deepEqual(s.player,{x:2,y:1});assert.equal(robbyTile(s,2,1),'empty');assert.equal(s.moves,1);stepRobby(s,'up');assert.equal(s.moves,1);
});
test('exit stays locked until every energy heart is collected',()=>{
 const s=newRobby(['#######','#REh..#','#######']);stepRobby(s,'right');assert.equal(s.moves,0);assert.equal(s.phase,'playing');
 const g=newRobby(['#######','#Rh.E.#','#######']);for(const d of ['right','right','right'] as Direction[])stepRobby(g,d);assert.equal(g.phase,'won');assert.equal(g.hearts,1);const snapshot=robbySnapshot(g);stepRobby(g,'left');assert.deepEqual(robbySnapshot(g),snapshot);
});
test('digging below a sphere allows one tick to escape before a collision',()=>{
 const s=newRobby(['#######','#.O...#','#Rm...#','#mm..E#','#######']);stepRobby(s,'right');assert.equal(s.phase,'playing');assert.equal(s.objects[0].moving,true);stepRobby(s,'left');assert.equal(s.phase,'playing');assert.equal(s.objects[0].y,2);
 const hit=newRobby(['#######','#.O...#','#Rm...#','#mm..E#','#######']);stepRobby(hit,'right');stepRobby(hit);assert.equal(hit.phase,'lost');assert.equal(hit.events.at(-1)?.kind,'lose');
});
test('moss and uncollected hearts support spheres; spheres cannot phase through them',()=>{
 const s=newRobby(['#######','#mOm..#','#mhm..#','#R..E.#','#######']);for(let i=0;i<10;i++)stepRobby(s);assert.equal(s.objects[0].y,1);
});
test('resting spheres push sideways only into empty space, never up or into moss',()=>{
 const s=newRobby(['########','#RO..mE#','########']);stepRobby(s,'right');assert.equal(s.player.x,2);assert.equal(s.objects[0].x,3);stepRobby(s,'right');assert.equal(s.objects[0].x,4);stepRobby(s,'right');assert.equal(s.player.x,3);assert.equal(s.objects[0].x,4);
 const g=newRobby(['######','#.O..#','#.R.E#','######']);stepRobby(g,'up');assert.equal(g.player.y,2);
});
test('a sphere rolls off a hard support only when both side and diagonal destination are clear',()=>{
 const s=newRobby(['########','#..O...#','#..#...#','#Rm..E.#','########']);stepRobby(s);assert.equal(s.objects[0].x,2);assert.equal(s.objects[0].y,1);stepRobby(s);assert.equal(s.objects[0].x,2);assert.equal(s.objects[0].y,2);
 const g=newRobby(['########','#.mO...#','#.m#m..#','#Rm..E.#','########']);stepRobby(g);assert.equal(g.objects[0].x,3);assert.equal(g.objects[0].y,1);
});
test('cyan capsules rise upward through empty cells but stop at moss',()=>{
 const s=newRobby(['#######','#..m..#','#.....#','#..B..#','#R..E.#','#######']);stepRobby(s);assert.equal(s.objects[0].y,2);stepRobby(s);assert.equal(s.objects[0].y,2);
});
test('moves are final, terminal states stay final and restarting creates a fresh puzzle',()=>{
 const rows=['#####','#RhE#','#####'];const won=newRobby(rows);
 stepRobby(won,'right');stepRobby(won,'right');assert.equal(won.phase,'won');
 const before=robbySnapshot(won);stepRobby(won,'left');assert.deepEqual(robbySnapshot(won),before);
 const fresh=newRobby(rows);assert.equal(fresh.moves,0);assert.equal(fresh.hearts,0);assert.equal(fresh.phase,'playing');
 const lost=newRobby(['#######','#.O...#','#Rm...#','#mm..E#','#######']);stepRobby(lost,'right');stepRobby(lost);
 assert.equal(lost.phase,'lost');const defeat=robbySnapshot(lost);stepRobby(lost,'left');assert.deepEqual(robbySnapshot(lost),defeat);
 assert.equal('history' in fresh,false);
});
test('malformed levels are rejected',()=>{
 assert.throws(()=>newRobby(['###','##']));assert.throws(()=>newRobby(['###','#R#','###']));
});
test('start confirmation storage is isolated, versioned and tolerates blocked storage',()=>{
 const map=new Map<string,string>(),storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value);},removeItem:(key:string)=>{map.delete(key);}};
 const store=robbyConfirmationStore(storage);assert.equal(store.read(),false);assert.equal(store.save(),true);assert.equal(store.read(),true);assert.ok(map.has(ROBBY_ACK_KEY));storage.setItem(ROBBY_ACK_KEY,'old');assert.equal(store.read(),false);store.clear();assert.equal(map.size,0);assert.equal(robbyConfirmationStore(null).save(),false);
});
test('the former prototype regression map can be completed without rushing, including all eight hearts',()=>{
 const s=newRobby(robbyPrototypeRows(0)),map:Record<string,Direction>={U:'up',D:'down',L:'left',R:'right'};
 // A real route through the archived prototype level; waiting after every move proves
 // that success does not depend on frame rate or speed-running a falling rock.
 const route='UURULLUUURURRRDRRRRRRRRDDDDDLRDDLLLLLLLUURURUUUUURRRRRR';
 for(const letter of route){stepRobby(s,map[letter]);for(let i=0;i<12;i++)stepRobby(s);assert.notEqual(s.phase,'lost');}
 assert.equal(s.hearts,8);assert.equal(s.phase,'won');
});

test('all traversable cells begin overgrown except the robot and occupied object cells',()=>{
 const s=newRobby();for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){
  if(robbyTile(s,x,y)!=='empty')continue;
  assert.ok((s.player.x===x&&s.player.y===y)||s.objects.some(o=>o.x===x&&o.y===y),`unexpected pre-cleared tunnel ${x},${y}`);
 }
 assert.equal(robbyLevelRows().join('').includes('.'),false);
});
test('clearing a moss tile beside a supported sphere triggers a horizontal roll, then a separate fall',()=>{
 const s=newRobby(['########','#..OmR.#','#.m#..E#','#mmmmmm#','########']);
 stepRobby(s,'left');assert.equal(s.objects[0].x,3,'the robot occupies the newly cleared tile');
 stepRobby(s,'right');assert.equal(s.objects[0].x,4);assert.equal(s.objects[0].y,1,'rolling must not cut diagonally');
 stepRobby(s);assert.equal(s.objects[0].x,4);assert.equal(s.objects[0].y,2,'gravity follows on the next tick');
 assert.equal(robbyTile(s,2,2),'moss');
});
test('a sphere cannot roll into the player, through grass or over an occupied diagonal cell',()=>{
 for(const rows of [
  ['########','#..Omm.#','#.m#m.E#','#Rmmmmm#','########'],
  ['########','#..O...#','#.m#O.E#','#Rmmmmm#','########']
 ]){const s=newRobby(rows);stepRobby(s);assert.equal(s.objects[0].x,3);assert.equal(s.objects[0].y,1);}
});

test('the outer collision ring is invisible while interior puzzle walls stay visible and solid',()=>{
 const s=newRobby();for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){
  const edge=x===0||y===0||x===s.width-1||y===s.height-1;
  assert.equal(robbyInterior(s,x,y),!edge);
  if(edge)assert.equal(robbyTile(s,x,y),'wall');
 }
 assert.equal(robbyInterior(s,6,4),true);assert.equal(robbyTile(s,6,4),'wall');
 const g=newRobby(['#####','#R..#','#..E#','#####']);stepRobby(g,'left');stepRobby(g,'up');assert.deepEqual(g.player,{x:1,y:1});
});

for(const side of [-1,1]){
 test(`sphere rolls ${side<0?'left':'right'} off moss when side and diagonal are dug, with time to escape`,()=>{
  // Robot digs the diagonal first, then the side, and leaves the side tile.
  const s=newRobby(['#########','#mmmOmmm#','#mmmmmmm#','#mmmRmmE#','#########']);
  const direction=side<0?'left':'right';
  stepRobby(s,direction);stepRobby(s,'up');
  assert.deepEqual({x:s.objects[0].x,y:s.objects[0].y},{x:4,y:1});
  stepRobby(s,'up');assert.equal(s.objects[0].x,4,'no rolling into the robot');
  stepRobby(s,'down');
  assert.equal(s.objects[0].x,4+side);assert.equal(s.objects[0].y,1,'roll sideways before falling');
  assert.equal(s.objects[0].moving,false);assert.equal(s.phase,'playing');
  const waiting=structuredClone(s);
  stepRobby(s,direction);assert.equal(s.phase,'playing','the robot can escape');
  assert.equal(s.objects[0].y,2,'gravity follows the roll');
  stepRobby(waiting);assert.equal(waiting.phase,'playing','one warning tick when still directly below');
  stepRobby(waiting);assert.equal(waiting.phase,'lost','waiting under the stone is not safe forever');
 });
}

test('straight falling takes priority even when a sideways escape route exists',()=>{
 const s=newRobby(['########','#mmO...#','#mm....#','#Rmmm.E#','########']);
 stepRobby(s);assert.equal(s.objects[0].x,3);assert.equal(s.objects[0].y,2);
});

for(const side of [-1,1]){
 test(`digging the ${side<0?'lower-left':'lower-right'} diagonal last starts a roll and permits escape`,()=>{
  const s=newRobby(['#########','#mmmOmmm#','#mmmmmmm#','#mmmRmmE#','#########']);
  s.player={x:4+side*2,y:1};s.tiles[s.player.y*s.width+s.player.x]='empty';
  const direction=side<0?'left':'right';
  // Approach from the side without removing the moss directly below.
  stepRobby(s,side<0?'right':'left');
  assert.equal(s.objects[0].x,4);
  stepRobby(s,'down');assert.equal(s.objects[0].x,4+side);assert.equal(s.objects[0].y,1);
  stepRobby(s,'down');assert.equal(s.phase,'playing');assert.equal(s.objects[0].y,2);
  assert.equal(robbyTile(s,4,2),'moss','support directly below the original position stays intact');
 });
}

test('a manual sphere push cannot add a second horizontal edge roll in the same tick',()=>{
 const s=newRobby(['#########','#RO.....#','#m##.mmE#','#########']);
 stepRobby(s,'right');assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,1]);assert.equal(s.events.filter(e=>e.kind==='push').length,1);assert.equal(s.events.some(e=>e.kind==='fall'),false);
 stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[4,1],'an exposed edge still rolls naturally on the next tick');
 stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[4,2],'gravity still follows the edge roll');
});
test('a single manual push on a solid floor has no horizontal momentum',()=>{
 for(const cargo of ['O','C','D']){
  const s=newRobby(['#########',`#R${cargo}....E#`,'#########']);stepRobby(s,'right');
  for(let i=0;i<30;i++)stepRobby(s);
  assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,1]);assert.deepEqual(s.player,{x:2,y:1});
 }
});

test('a manually pushed sphere still falls down a cleared shaft without continuing sideways',()=>{
 const s=newRobby(['########','#RO....#','#mm.mmE#','#mm.mmm#','########']);
 stepRobby(s,'right');assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,2]);
 stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,3]);
});
