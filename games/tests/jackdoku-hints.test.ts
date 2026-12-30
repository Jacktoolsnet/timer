import test from 'node:test';
import assert from 'node:assert/strict';
import {ALL,conflicts,createRun,digits,enter,finished,nextHint} from '../src/lib/jackdoku-engine.ts';
import {hintEvidence} from '../src/lib/jackdoku-hints.ts';

test('the reported pink proposal is proven by visible row, column and block values',()=>{
 const board=['050607209','920030040','000080030','030492005','009000070','500376490','005100024','306720050','070908103'].flatMap(row=>[...row].map(Number));
 assert.deepEqual(conflicts(board),[]);const before=[...board],hint=nextHint(board)!;
 assert.equal(hint.cell,12);assert.equal(hint.value,5);assert.equal(hint.steps[0].kind,'single');
 const [proof]=hintEvidence(board,hint.steps);assert.deepEqual(board,before);
 assert.deepEqual(proof.units.map(u=>u.unit),[1,12,19]);
 assert.deepEqual(proof.units.map(u=>u.values),[[2,3,4,9],[1,3,4,6,7,9],[3,6,7,8]]);
 const columnMask=proof.units[1].values.reduce((mask,v)=>mask&~(1<<(v-1)),ALL);
 assert.deepEqual(digits(columnMask),[2,5,8]); // Orange, pink and red.
 assert.ok(proof.units[0].values.includes(2));assert.ok(proof.units[2].values.includes(8));
 assert.deepEqual(proof.initial,[5]);assert.deepEqual(proof.remaining,[5]);
 const excluded=new Set(proof.units.flatMap(u=>u.values));assert.equal(excluded.size,8);assert.ok(!excluded.has(5));
});

test('evidence distinguishes direct singles, earlier eliminations and unique positions in a unit',()=>{
 let direct=0,derived=0,hidden=0;
 for(const difficulty of ['easy','medium','hard'] as const){
  const run=createRun(difficulty,66);let count=0;
  while(!finished(run)){
   const hint=nextHint(run.values)!;assert.ok(hint);const before=[...run.values],steps=JSON.stringify(hint.steps);
   const proofs=hintEvidence(run.values,hint.steps),proof=proofs.at(-1)!;
   assert.deepEqual(run.values,before);assert.equal(JSON.stringify(hint.steps),steps);
   assert.equal(hint.value,run.solution[hint.cell]);
   if(proof.step.kind==='single'){
    assert.deepEqual(proof.remaining,[hint.value]);
    if(proof.initial.length===1){direct++;assert.deepEqual(proof.initial,proof.remaining);}
    else {derived++;assert.ok(proofs.slice(0,-1).some(p=>p.step.remove?.length));assert.ok(proof.initial.includes(hint.value));}
   }else{
    hidden++;assert.equal(proof.step.kind,'hidden');assert.deepEqual(proof.positions,[hint.cell]);assert.ok(proof.remaining.length>1);assert.equal(proof.units.length,1);
   }
   enter(run,hint.cell,hint.value);assert.ok(++count<82);
  }
 }
 assert.ok(direct>0);assert.ok(derived>0);assert.ok(hidden>0);
});
