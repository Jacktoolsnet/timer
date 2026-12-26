import test from 'node:test';
import assert from 'node:assert/strict';
import {robbySupplyChoices,robbySupplyMatches} from '../src/lib/robby-supply-matching.ts';

const requirements=[[[20,21,22]],[[10,11]],[[12,23]]];
const upper=[10,11,12],lower=[20,21,22,23];
const check=(possible:number[][])=>robbySupplyMatches(robbySupplyChoices(requirements),possible.length,(i,id)=>possible[i].includes(id));

test('seven useful loads do not suffice if only two can supply three upper inputs across different channels',()=>{
 const possible=[upper,upper,lower,lower,lower,lower,lower];
 for(const circuit of requirements)assert.equal(robbySupplyMatches(circuit,possible.length,(i,id)=>possible[i].includes(id)),true,'each individual circuit appears supplyable');
 assert.equal(check(possible),false,'a regional shortage remains despite the total count');
});

test('an additional upper delivery removes the cross-channel shortage without requiring specific assignments',()=>{
 assert.equal(check([upper,upper,upper,lower,lower,lower,lower]),true);
});

test('joint supply can reassign an already matched load instead of using a greedy first choice',()=>{
 const possible=[[10,11],[10]];
 assert.equal(robbySupplyMatches([[10,11]],2,(i,id)=>possible[i].includes(id)),true);
});

test('a load holding a terminal door remains an alternative to supplying every input plate',()=>{
 const alternatives=[[[10,11],[30]],[[12],[31]]],possible=[[30],[12]];
 assert.deepEqual(robbySupplyChoices(alternatives),[[10,11,12],[10,11,31],[30,12],[30,31]]);
 assert.equal(robbySupplyMatches(robbySupplyChoices(alternatives),2,(i,id)=>possible[i].includes(id)),true);
});

test('matching does not mutate requirements and one load cannot fill two channels at once',()=>{
 const choices=robbySupplyChoices([[[10]],[[11]]]),before=structuredClone(choices);
 assert.equal(robbySupplyMatches(choices,1,()=>true),false);assert.deepEqual(choices,before);
 assert.equal(robbySupplyMatches(robbySupplyChoices([]),0,()=>false),true);
 assert.equal(robbySupplyMatches([],0,()=>true),false);
});
