import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dokuBoard,dokuMetrics,dokuResult,dokuTier} from '../src/doku-validation.js';
import {dokuSolution} from './doku-fixture.js';
const board={game:'jackdoku',mode:'random',track:'easy',ruleset:'sudoku-v1'};
const metrics={elapsedMs:240000,checks:0,hints:0};
test('Sudoku isolates difficulty, mode and immutable ruleset and rejects extra identity fields',()=>{
 for(const track of ['easy','medium','hard'])assert.equal(dokuBoard({...board,track}).track,track);
 for(const extra of [{track:['easy']},{track:null},{track:'expert'},{mode:'daily'},{ruleset:'old'},{game:'robby-quest'},{name:'person'}])assert.throws(()=>dokuBoard({...board,...extra}));
});
test('Sudoku bounds time and integer assistance counters; assistance tiers precede time',()=>{
 assert.deepEqual(dokuMetrics(metrics),metrics);
 for(const extra of [{elapsedMs:0},{elapsedMs:999},{elapsedMs:86400001},{elapsedMs:NaN},{elapsedMs:Infinity},{checks:-1},{hints:1.5},{checks:100001},{name:'player'}])assert.throws(()=>dokuMetrics({...metrics,...extra}));
 assert.equal(dokuTier(metrics),0);assert.equal(dokuTier({...metrics,checks:1}),1);assert.equal(dokuTier({...metrics,hints:1}),2);assert.equal(dokuTier({...metrics,hints:1,checks:100}),2);
});
test('Sudoku submission must solve the exact issued seed and difficulty',()=>{
 for(const difficulty of ['easy','medium','hard'] as const)for(const seed of [0,1,2,42,0xffffffff]){
  const solution=dokuSolution(difficulty,seed);assert.deepEqual(dokuResult({...metrics,solution},difficulty,seed),metrics);
  for(const wrong of ['0'.repeat(81),'1'.repeat(81),solution.slice(1),solution.replaceAll('1','2'),dokuSolution(difficulty,seed+20)])assert.throws(()=>dokuResult({...metrics,solution:wrong},difficulty,seed));
 }
 assert.throws(()=>dokuResult({...metrics,solution:dokuSolution('easy',42),name:'person'},'easy',42));
});
