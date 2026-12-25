import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,ROBBY_BOMB_FUSE} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

test('both workshops remain potentially solvable, including the initially sealed bomb gate',()=>{
 for(let level=0;level<2;level++)assert.equal(robbyHasPossibleRoute(newRobby(robbyLevelRows(level))),true);
});
test('prototype: a spent bomb that missed the sealed gate makes the portal unreachable',()=>{
 const s=newRobby(robbyPrototypeRows(1));s.objects=s.objects.filter(o=>o.kind!=='bomb');
 assert.equal(robbyHasPossibleRoute(s),false);
 s.tiles[4*s.width+7]='empty';assert.equal(robbyHasPossibleRoute(s),true);
});
test('remaining or armed bombs prevent premature failure before opening a gate',()=>{
 const s=newRobby(['#########','#R.DX.hE#','#########']);assert.equal(robbyHasPossibleRoute(s),true);
 s.objects[0].fuse=ROBBY_BOMB_FUSE;assert.equal(robbyHasPossibleRoute(s),true);
 s.objects=[];assert.equal(robbyHasPossibleRoute(s),false);
});
test('a bomb trapped in another room cannot justify a sealed gate forever',()=>{
 const s=newRobby(['#########','#R.X..hE#','#########','#D......#','#########']);
 assert.equal(robbyHasPossibleRoute(s),false);
});
test('a disconnected required heart blocks completion even when the portal is reachable',()=>{
 const s=newRobby(['#######','#R..E.#','#######','#h....#','#######']);assert.equal(robbyHasPossibleRoute(s),false);
});
test('a permanently wedged stone or ceiling balloon blocks a required passage',()=>{
 for(const rows of [
  ['#######','#R#hE.#','#..O#.#','#######'],
  ['#######','#R.BhE#','#######']
 ])assert.equal(robbyHasPossibleRoute(newRobby(rows)),false);
});
test('pushable stones, diggable supports and moving objects are not mistaken for permanent barriers',()=>{
 for(const rows of [
  ['#######','#R.OhE#','#######'],
  ['#######','#R.OhE#','#mmmmm#','#######']
 ])assert.equal(robbyHasPossibleRoute(newRobby(rows)),true);
 const s=newRobby(['#######','#R#hE.#','#..O#.#','#######']);s.objects[0].moving=true;assert.equal(robbyHasPossibleRoute(s),true);
});
test('reachable bombs may remove an otherwise frozen blocker',()=>{
 const s=newRobby(['#######','#R#hE.#','#D.O#.#','#######']);assert.equal(robbyHasPossibleRoute(s),true);
});
test('route analysis never mutates the archived prototype and accepts its complete solution',()=>{
 const s=newRobby(robbyPrototypeRows(0));const before=structuredClone(s);robbyHasPossibleRoute(s);assert.deepEqual(s,before);
 for(const ch of 'UURULLUUURURRRDRRRRRRRRDDDDDLRDDLLLLLLLUURURUUUUURRRRRR'){
  stepRobby(s,({U:'up',D:'down',L:'left',R:'right'} as const)[ch as 'U'|'D'|'L'|'R']);
  assert.equal(robbyHasPossibleRoute(s),true);
  for(let i=0;i<12;i++){stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);}
 }
 assert.equal(s.phase,'won');
});

test('a falling stone only marks the route impossible after it is permanently wedged',()=>{
 const s=newRobby(['#######','#R#O..#','#.#.E.#','#...#.#','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(s.phase,'playing');assert.equal(robbyHasPossibleRoute(s),false);
});


test('a reachable remote plate alone cannot keep a gate open after Robby leaves it',()=>{
 const s=newRobby(['##########','#R.1..I.E#','##########']);
 assert.equal(robbyHasPossibleRoute(s),false);
 s.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true,'cargo can maintain remote power');
});
test('a crate dropped below its plate into a floor pit cannot fly back up to power the gate',()=>{
 const s=newRobby(['##########','#R.1..I.E#','#.....#..#','#.....#..#','##########']);
 s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(s.objects[0].y,2);
 assert.equal(robbyHasPossibleRoute(s),false,'a transient lift cannot power this remote gate long enough to reach it');
 stepRobby(s);stepRobby(s);assert.equal(s.objects[0].y,3);
 assert.equal(robbyHasPossibleRoute(s),false,'no standing cell below the crate, no lift to the plate');
});
test('one movable weight cannot supply two remote plates simultaneously',()=>{
 const s=newRobby(['############','#R.1.1..I.E#','############']);
 s.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),false);
 s.objects.push({id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true);
});
test('a weight trapped across its own closed gate cannot activate a reachable remote plate',()=>{
 const s=newRobby(['##########','#R.1..ICE#','##########']);
 assert.equal(robbyHasPossibleRoute(s),false);
});
test('an adjacent plate remains usable by Robby without any cargo',()=>{
 const s=newRobby(['#######','#R1IE.#','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(s.phase,'won');
});


test('a crate cannot climb a cleared shaft through imaginary consecutive upward pushes',()=>{
 const s=newRobby(['##########','#R.1..I.E#','#.....#..#','#.....#..#','#.....#..#','##########']);
 s.objects.push({id:0,kind:'crate',x:3,y:3,moving:false});
 assert.equal(robbyHasPossibleRoute(s),false,'one warning-tick lift cannot recover two lost rows');
});
test('a remote gate cannot be held by the very weight being pushed through it',()=>{
 const s=newRobby(['###########','#R.1#...#.#','#...#...#.#','#...I.2.JE#','###########']);
 s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),false,'the first crate cannot leave its own circuit and power the second behind it');
});
test('a real conveyor may carry cargo through a gate while Robby holds a remote plate',()=>{
 const s=newRobby(['###########','#R1.#...#.#','#...#...#.#','#..>I.2.JE#','###########']);
 s.objects.push({id:0,kind:'crate',x:3,y:3,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true,'automatic transport does not require Robby to push and hold a remote plate at once');
});

test('a temporary upward lift may still open a gate immediately beside Robby',()=>{
 const s=newRobby(['#######','###1###','#..CIE#','#..R###','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'up');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(s.phase,'won');
});


test('cargo may leave its own plate directly into an adjacent gate and power another circuit beyond it',()=>{
 const s=newRobby(['###########','#RC1I.2.JE#','#mmm#mmm#.#','#mmm#mmm#.#','###########']);
 for(let i=0;i<4;i++){assert.equal(robbyHasPossibleRoute(s),true);stepRobby(s,'right');}
 assert.equal(s.objects[0].x,6);assert.equal(robbyHasPossibleRoute(s),true);
 // Walk around the second crate without removing its supporting moss.
 for(const direction of ['down','down','right','right','up','up','right','right'] as const){
  stepRobby(s,direction);assert.equal(robbyHasPossibleRoute(s),true);
 }
 assert.equal(s.phase,'won');
});

test('adjacent cargo that mutually blocks both push directions permanently seals a narrow passage',()=>{
 for(const cargo of ['CC','OO','CO','CCC']){
  const row='#R.'+cargo+'.hE.#',wall='#'.repeat(row.length),g=newRobby([wall,row,wall]);
  assert.equal(robbyHasPossibleRoute(g),false,`stationary ${cargo} cannot be pushed as a train or pulled apart`);
 }
});

test('a jammed pair cannot be treated as freely available weights for remote pressure plates',()=>{
 const g=newRobby(['############','#R......ImE#','#m1mCC1m#mm#','############']);
 assert.equal(robbyHasPossibleRoute(g),false,'the upper walking route does not make the jammed weights usable');
});

test('a neighbouring object that can fall still frees the whole cargo group',()=>{
 const g=newRobby(['##########','#R.CC.hE.#','####mmmmm#','##########']);
 assert.equal(robbyHasPossibleRoute(g),true,'grow possible moves from the free end, not from an imaginary simultaneous shove');
});

test('conveyors can separate adjacent cargo, so a temporary queue is not a permanent jam',()=>{
 const g=newRobby(['##########','#R.>>.hE.#','##########']);
 g.objects.push({id:0,kind:'crate',x:3,y:1,moving:false},{id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(g),true);
});

test('bombs and future laser destruction may still release mutually blocked cargo',()=>{
 const bomb=newRobby(['##########','#R.CD.hE.#','##########']);assert.equal(robbyHasPossibleRoute(bomb),true);
 const laser=newRobby(['##########','#R.CZ.hE.#','##########']);laser.objects.push({id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(laser),true,'a crate on a rhythmic barrier can burn away');
});

test('a mutual jam analysis never mutates the game or mistakes moving cargo for a settled blockage',()=>{
 const g=newRobby(['##########','#R.CC.hE.#','##########']);g.objects[1].moving=true;
 const before=structuredClone(g);assert.equal(robbyHasPossibleRoute(g),true);assert.deepEqual(g,before);
 g.objects[1].moving=false;assert.equal(robbyHasPossibleRoute(g),false);
});

test('a cargo portal may remove one neighbour and release a blocked pair',()=>{
 const row='#R.CphE..p.#',wall='#'.repeat(row.length),g=newRobby([wall,row,wall]);
 g.objects.push({id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(g),true,'automatic transport can free the front of the queue');
});

test('the compact jam regression starts solvable: separated crates can supply both plates',()=>{
 const g=newRobby(['############','#R.....hImE#','#m1CmC1m#mm#','############']);
 for(const d of ['right','right','right','down','left','right','right','up','right','right','right','right','right'] as const){
  assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,d);assert.notEqual(g.phase,'lost');
 }
 assert.equal(g.phase,'won');
});

test('an irrelevant jam does not end a level with an alternative route to its heart and exit',()=>{
 const g=newRobby(['##########','#R.hE....#','#..CC....#','##########']);
 assert.equal(robbyHasPossibleRoute(g),true,'only a jam that prevents completion is a dead end');
});
