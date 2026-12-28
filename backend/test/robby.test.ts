import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyBoard,robbyResult,ROBBY_MAX_POINTS,ROBBY_LEVEL_COUNT} from '../src/robby-validation.js';
const board={game:'robby-quest',mode:'level',track:'level-01',ruleset:'workshop-v1'};
const result={points:800,steps:80,elapsedMs:18000};
test('Robby boards explicitly isolate every level and immutable ruleset',()=>{
 for(let level=1;level<=ROBBY_LEVEL_COUNT;level++)assert.equal(robbyBoard({...board,track:'level-'+String(level).padStart(2,'0')}).track,'level-'+String(level).padStart(2,'0'));
 for(const change of [{track:'level-00'},{track:'level-101'},{track:'level-1'},{track:'level-0100'},{game:'jackinvaders'},{ruleset:'old'},{mode:'adventure'},{name:'Alice'}])assert.throws(()=>robbyBoard({...board,...change}));
});
test('Robby only accepts bounded completed-level score and active-tick metrics',()=>{
 assert.deepEqual(robbyResult(result,board.track),result);
 for(const change of [{points:700},{points:1125},{steps:0},{steps:101},{steps:1.5},{elapsedMs:18001},{elapsedMs:0},{elapsedMs:Infinity},{ticket:'secret'},{name:'Alice'}])assert.throws(()=>robbyResult({...result,...change},board.track));
 for(let i=0;i<ROBBY_LEVEL_COUNT;i++)assert.equal(robbyResult({...result,points:ROBBY_MAX_POINTS[i]},'level-'+String(i+1).padStart(2,'0')).points,ROBBY_MAX_POINTS[i]);
 assert.throws(()=>robbyResult({...result,points:1425},'level-20'));
});

test('unpublished chapter redesign permits only the new optional flower allowance',()=>{
 assert.deepEqual(ROBBY_MAX_POINTS.slice(0,24),Array(24).fill(800));
 assert.deepEqual(ROBBY_MAX_POINTS.slice(24,30),[1000,800,800,800,800,800]);
 assert.equal(robbyResult({...result,points:1000},'level-25').points,1000);
 for(const track of ['level-21','level-22','level-23','level-24','level-26','level-27','level-28','level-29','level-30'])assert.throws(()=>robbyResult({...result,points:825},track));
 assert.equal(robbyResult({...result,points:800},'level-01').points,800);
 assert.throws(()=>robbyResult({...result,points:825},'level-01'));
});

test('revised network chapter only permits the quiet rotunda optional flowers',()=>{
 assert.deepEqual(ROBBY_MAX_POINTS.slice(30,40),[800,800,800,800,1000,800,800,800,800,800]);
 assert.equal(robbyResult({...result,points:1000},'level-35').points,1000);
 assert.throws(()=>robbyResult({...result,points:1025},'level-35'));
 for(const level of [31,32,33,34,36,37,38,39,40])assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
});

test('revised balance chapter only permits the optional courtyard flowers',()=>{
 assert.deepEqual(ROBBY_MAX_POINTS.slice(40,50),[800,800,800,800,1000,800,800,800,800,800]);
 assert.equal(robbyResult({...result,points:1000},'level-45').points,1000);
 assert.throws(()=>robbyResult({...result,points:1025},'level-45'));
 for(const level of [41,42,43,44,46,47,48,49,50])assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
});


test('revised spatial chapter keeps six to eight required weights and only optional flowers score extra',()=>{
 assert.deepEqual(ROBBY_MAX_POINTS.slice(50,60),[800,800,800,800,1000,800,800,800,800,800]);
 assert.equal(robbyResult({...result,points:1000},'level-55').points,1000);
 assert.throws(()=>robbyResult({...result,points:1025},'level-55'));
 for(const level of [51,52,53,54,56,57,58,59,60])assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
});


test('revised rhythm chapter uses eight hearts without expired prototype bonus allowances',()=>{
 assert.deepEqual(ROBBY_MAX_POINTS.slice(60,70),Array(10).fill(800));
 for(let level=61;level<=70;level++){
  assert.equal(robbyResult(result,'level-'+level).points,800);
  assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
 }
});


test('revised garden chapter removes the old prototype bonus allowances',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 assert.deepEqual(ROBBY_MAX_POINTS.slice(70,80),Array(10).fill(800));
 for(let level=71;level<=80;level++){
  assert.equal(robbyResult(result,'level-'+level).points,800);
  assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
 }
});

test('revised chain chapter accepts only its eight mandatory hearts',()=>{
 assert.deepEqual(ROBBY_MAX_POINTS.slice(80,90),Array(10).fill(800));
 for(let level=81;level<=90;level++){
  assert.equal(robbyResult(result,'level-'+level).points,800);
  assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
 }
});

test('revised final chapter accepts only its eight mandatory hearts',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 assert.deepEqual(ROBBY_MAX_POINTS.slice(90,100),Array(10).fill(800));
 for(let level=91;level<=100;level++){
  assert.equal(robbyResult(result,'level-'+level).points,800);
  assert.throws(()=>robbyResult({...result,points:825},'level-'+level));
 }
});
