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

test('Berlin daily dates handle midnight, year changes and both DST transitions independently of client timezones',async()=>{
 const {dokuDay,validDokuDay,dailyDifficulty}=await import('../src/doku-calendar.js');
 for(const [stamp,day] of [['2026-12-31T22:59:59Z','2026-12-31'],['2026-12-31T23:00:00Z','2027-01-01'],['2026-06-30T21:59:59Z','2026-06-30'],['2026-06-30T22:00:00Z','2026-07-01'],['2026-03-29T00:59:59Z','2026-03-29'],['2026-03-29T01:00:00Z','2026-03-29'],['2026-10-25T00:59:59Z','2026-10-25'],['2026-10-25T01:00:00Z','2026-10-25']])assert.equal(dokuDay(new Date(stamp)),day);
 for(const bad of ['2026-02-29','2026-02-31','2026-13-01','26-01-01',['2026-01-01'],null])assert.equal(validDokuDay(bad),false);
 assert.equal(validDokuDay('2028-02-29'),true);
 assert.equal(new Set(['2026-12-29','2026-12-30','2026-12-31'].map(dailyDifficulty)).size,3);
 assert.equal(dokuBoard({...board,mode:'daily',day:'2026-12-31'}).day,'2026-12-31');
 for(const change of [{day:'2026-12-31'},{mode:'daily'},{mode:'daily',day:'2026-02-31'},{mode:['daily'],day:'2026-12-31'}])assert.throws(()=>dokuBoard({...board,...change}));
});
