import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyGateOpen,robbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robby60Workshop as workshop} from './robby-60-jam-fixture.ts';

test('60: a crate stranded against the bottom-right wall cannot replace the missing II weight',()=>{
 const {g,inputs,jam}=workshop(true);
 assert.ok(jam);assert.equal(robbyHasPossibleRoute(jam),false,'detect the missing delivery as soon as the crate settles, not only after collecting every heart');
 assert.equal(g.hearts,8);assert.equal(g.objects.length,8);assert.equal(g.phase,'playing');
 assert.ok(g.objects.some(o=>o.x===13&&o.y===9));
 assert.ok(g.objects.some(o=>o.x===11&&o.y===4));
 assert.ok(g.objects.some(o=>o.x===14&&o.y===8));
 assert.equal(robbyGateOpen(g,8,8),false);
 const replay=newRobby(robbyLevelRows(59));for(const d of inputs)stepRobby(replay,d);
 assert.deepEqual(robbySnapshot(replay),robbySnapshot(g));
 const before=robbySnapshot(g);assert.equal(robbyHasPossibleRoute(g),false);assert.deepEqual(robbySnapshot(g),before);
});

test('60: a future transfer in the actual crossing direction remains an optimistic possibility',()=>{
 const {g}=workshop(true),I=g.circuits!.find(c=>c.channel===1)!,II=g.circuits!.find(c=>c.channel===2)!;
 // Isolate the ordering rule, without claiming this artificial variation has
 // a complete physical solution: unknown is preferable to a false defeat.
 [I.gates,II.gates]=[II.gates,I.gates];
 assert.equal(robbyHasPossibleRoute(g),true);
});

test('60: an outside drop/storage approach is not mistaken for a sealed corner entry',()=>{
 const {g}=workshop(true);g.tiles[9*g.width+9]='empty';
 assert.equal(robbyHasPossibleRoute(g),true);
});

test('60: preserving the right-hand pushing position remains a complete real-input solution',()=>{
 const {g,go}=workshop();
 const exit=g.tiles.indexOf('exit');go(exit%g.width,Math.floor(exit/g.width));assert.equal(g.phase,'won');
});
