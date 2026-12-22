import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,undoRobby,robbySnapshot,robbyTile,robbyLevelRows,type Direction} from '../src/lib/robby-engine.ts';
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
 const s=newRobby(['#######','#.O...#','#.h...#','#R..E.#','#######']);for(let i=0;i<10;i++)stepRobby(s);assert.equal(s.objects[0].y,1);
});
test('resting spheres push sideways only into empty space, never up or into moss',()=>{
 const s=newRobby(['########','#RO..mE#','########']);stepRobby(s,'right');assert.equal(s.player.x,2);assert.equal(s.objects[0].x,3);stepRobby(s,'right');assert.equal(s.objects[0].x,4);stepRobby(s,'right');assert.equal(s.player.x,3);assert.equal(s.objects[0].x,4);
 const g=newRobby(['######','#.O..#','#.R.E#','######']);stepRobby(g,'up');assert.equal(g.player.y,2);
});
test('a sphere rolls off a hard support only when both side and diagonal destination are clear',()=>{
 const s=newRobby(['########','#..O...#','#..#...#','#Rm..E.#','########']);stepRobby(s);assert.equal(s.objects[0].x,2);assert.equal(s.objects[0].y,2);
 const g=newRobby(['########','#.mO...#','#.m#m..#','#Rm..E.#','########']);stepRobby(g);assert.equal(g.objects[0].x,3);assert.equal(g.objects[0].y,1);
});
test('cyan capsules rise upward through empty cells but stop at moss',()=>{
 const s=newRobby(['#######','#..m..#','#.....#','#..B..#','#R..E.#','#######']);stepRobby(s);assert.equal(s.objects[0].y,2);stepRobby(s);assert.equal(s.objects[0].y,2);
});
test('undo restores the complete pre-move puzzle including removed moss, cores and dynamic objects',()=>{
 const s=newRobby(['#######','#..O..#','#Rhm..#','#m..E.#','#######']);const before=robbySnapshot(s);stepRobby(s,'right');assert.equal(s.hearts,1);stepRobby(s);assert.equal(undoRobby(s),true);const after=robbySnapshot(s);after.tick=before.tick;assert.deepEqual(after,before);assert.equal(s.history.length,0);assert.equal(undoRobby(s),false);
});
test('undo can recover from defeat and victory',()=>{
 const lost=newRobby(['#######','#.O...#','#Rm...#','#mm..E#','#######']);stepRobby(lost,'right');stepRobby(lost);assert.equal(lost.phase,'lost');undoRobby(lost);assert.equal(lost.phase,'playing');assert.equal(lost.player.x,1);
 const won=newRobby(['#####','#RhE#','#####']);stepRobby(won,'right');stepRobby(won,'right');assert.equal(won.phase,'won');undoRobby(won);assert.equal(won.phase,'playing');assert.equal(won.hearts,1);
});
test('history is bounded and malformed levels are rejected',()=>{
 const s=newRobby(['######','#R..E#','######']);for(let i=0;i<400;i++)stepRobby(s,i%2?'left':'right');assert.equal(s.history.length,250);assert.throws(()=>newRobby(['###','##']));assert.throws(()=>newRobby(['###','#R#','###']));
});
test('start confirmation storage is isolated, versioned and tolerates blocked storage',()=>{
 const map=new Map<string,string>(),storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value);},removeItem:(key:string)=>{map.delete(key);}};
 const store=robbyConfirmationStore(storage);assert.equal(store.read(),false);assert.equal(store.save(),true);assert.equal(store.read(),true);assert.ok(map.has(ROBBY_ACK_KEY));storage.setItem(ROBBY_ACK_KEY,'old');assert.equal(store.read(),false);store.clear();assert.equal(map.size,0);assert.equal(robbyConfirmationStore(null).save(),false);
});
test('the shipped level can be completed without rushing, including all eight hearts',()=>{
 const s=newRobby(),map:Record<string,Direction>={U:'up',D:'down',L:'left',R:'right'};
 // A real route through the production level; waiting after every move proves
 // that success does not depend on frame rate or speed-running a falling rock.
 const route='UURULLUUURURRRDRRRRRRRRDDDDDLRDDLLLLLLLUURURUUUUURRRRRR';
 for(const letter of route){stepRobby(s,map[letter]);for(let i=0;i<12;i++)stepRobby(s);assert.notEqual(s.phase,'lost');}
 assert.equal(s.hearts,8);assert.equal(s.phase,'won');
});
