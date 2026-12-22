import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbyGateOpen,robbyCircuitPowered,robbyTile} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

test('pushing a crate over a cleared shaft drops it to the next support, one cell per tick',()=>{
 const s=newRobby(['#########','#RC.....#','#mm.mmmE#','#mm.mmmm#','#mmmmmmm#','#########']);
 stepRobby(s,'right');assert.deepEqual([s.objects[0].x,s.objects[0].y,s.objects[0].moving],[3,2,true]);
 stepRobby(s);assert.equal(s.objects[0].y,3);stepRobby(s);assert.equal(s.objects[0].y,3);assert.equal(s.objects[0].moving,false);
});
test('digging below a weighted plate gives time to escape, then drops the crate and closes its gate',()=>{
 const s=newRobby(['#########','#RC1.I.E#','#mmm.mmm#','#mmm.mmm#','#########']);
 stepRobby(s,'right');assert.equal(robbyGateOpen(s,5,1),true);assert.equal(s.objects[0].y,1);
 stepRobby(s,'down');stepRobby(s,'right');assert.equal(robbyGateOpen(s,5,1),true);assert.equal(s.objects[0].moving,true);
 stepRobby(s,'left');assert.equal(s.phase,'playing');assert.equal(s.objects[0].y,2);assert.equal(robbyCircuitPowered(s,1),false);
 assert.equal(robbyGateOpen(s,5,1),false);assert.equal(robbyTile(s,3,1),'plate');assert.ok(s.events.some(e=>e.kind==='gate'));
 assert.equal(robbyHasPossibleRoute(s),true,'this open lower room still allows a route around the closed gate');
});
test('an unsupported pressure plate does not suspend a crate in midair',()=>{
 const s=newRobby(['########','#R.1I.E#','#......#','########']);s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});
 assert.equal(robbyGateOpen(s,4,1),true);stepRobby(s);assert.equal(s.objects[0].y,2);assert.equal(robbyGateOpen(s,4,1),false);
});
test('square crates fall vertically but never roll sideways off a support',()=>{
 const s=newRobby(['#######','#..C..#','#..#..#','#R..E.#','#######']);
 for(let i=0;i<20;i++)stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y,s.objects[0].moving],[3,1,false]);
});
test('waiting beneath a crate is fatal after the same escape tick as a stone',()=>{
 const s=newRobby(['#######','#..C..#','#.Rm..#','#...E.#','#######']);
 stepRobby(s,'right');assert.equal(s.phase,'playing');stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'crush');
});
test('stacked crates fall bottom-up without overlapping or double stepping',()=>{
 const s=newRobby(['#######','#..C..#','#..C..#','#R..E.#','#######']);
 stepRobby(s);assert.deepEqual(s.objects.map(o=>[o.x,o.y]),[[3,2],[3,3]]);stepRobby(s);
 assert.deepEqual(s.objects.map(o=>[o.x,o.y]),[[3,2],[3,3]]);assert.ok(s.objects.every(o=>!o.moving));
});
test('a crate in free fall cannot be pushed sideways before it lands',()=>{
 const s=newRobby(['#######','#R.C..#','#.....#','#....E#','#######']);stepRobby(s);s.player={x:2,y:2};
 stepRobby(s,'right');assert.equal(s.player.x,2);assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,3]);
});

test('route analysis allows an unpushable crate to fall out of a narrow doorway',()=>{
 const s=newRobby(['#######','#R##hE#','#..C#.#','#.#...#','###...#','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);stepRobby(s);stepRobby(s);
 assert.equal(s.objects[0].y,4);assert.equal(s.phase,'playing');assert.equal(robbyHasPossibleRoute(s),true);
});
