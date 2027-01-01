import test from 'node:test';
import assert from 'node:assert/strict';
import {DOJO_IDS,BELT_COLORS,dojoQuestions,dojoEquation,dojoLimit,dojoProgress,mergeDojoProgress,dojoComplete,dojoImage,dojoMusic} from '../src/lib/calcu-fighter-dojos.ts';
import {dojoCopy} from '../src/lib/calcu-fighter-dojo-copy.ts';
import {existsSync} from 'node:fs';
for(const id of DOJO_IDS)test(`${id}: all nine belts have bounded exact arithmetic and unambiguous missing operands at Orange, Violet and Black`,()=>{
 for(let belt=0;belt<9;belt++)for(let seed=0;seed<60;seed++){
  const questions=dojoQuestions(seed,id,belt),max=dojoLimit(belt);assert.equal(questions.length,10);assert.deepEqual(questions,dojoQuestions(seed,id,belt));
  assert.equal(questions.filter(q=>q.missing!=='result').length,[2,5,8].includes(belt)?5:0);
  if(id==='mixed')assert.equal(new Set(questions.map(q=>q.op)).size,4);
  for(const q of questions){
   for(const n of [q.a,q.b,q.result,q.value,...q.choices])assert.ok(Number.isInteger(n)&&n>=0&&n<=max);
   assert.equal(new Set(q.choices).size,4);assert.ok(q.choices.includes(q.value));assert.equal(q.result,q.op==='+'?q.a+q.b:q.op==='−'?q.a-q.b:q.op==='×'?q.a*q.b:q.a/q.b);
   if(q.op==='÷')assert.ok(q.b>0);if(q.missing!=='result'){assert.ok(dojoEquation(q).includes('x'));assert.ok(!dojoEquation(q).includes('?'));if(q.op==='×')assert.ok(q.a>0&&q.b>0);if(q.op==='÷')assert.ok(q.result>0);}
   assert.ok(!dojoEquation(q,true).includes('x'));assert.ok(!dojoEquation(q,true).includes('?'));
  }
 }
});
test('belts are earned independently, exams require 8/10 in order, and neither practice nor failures erase progress',()=>{
 let progress=dojoProgress(null);assert.deepEqual(Object.values(progress.belts),[0,0,0,0,0]);
 assert.equal(dojoComplete(progress,'plus',1,true,7).promoted,false);assert.equal(dojoComplete(progress,'plus',3,true,10).promoted,false);assert.equal(dojoComplete(progress,'plus',1,false,10).promoted,false);
 for(let belt=1;belt<=8;belt++){const done=dojoComplete(progress,'plus',belt,true,8);assert.ok(done.promoted);progress=done.progress;assert.equal(progress.belts.plus,belt);assert.equal(progress.belts.minus,0);}
 assert.equal(dojoComplete(progress,'plus',9,true,10).promoted,false);assert.equal(dojoComplete(progress,'plus',8,true,0).progress.belts.plus,8);
 const other=dojoProgress({version:1,belts:{plus:2,minus:4}});assert.deepEqual(mergeDojoProgress(progress,other).belts,{plus:8,minus:4,multiply:0,divide:0,mixed:0});
 assert.deepEqual(dojoProgress({version:1,belts:{plus:-1,minus:99,mixed:3.5}}).belts,dojoProgress(null).belts);
});
test('five scenery/music sets and complete translated menus are available; headband has nine belt colours',()=>{
 assert.equal(BELT_COLORS.length,9);assert.equal(new Set(DOJO_IDS.map(dojoImage)).size,5);assert.equal(new Set(DOJO_IDS.map(dojoMusic)).size,5);
 for(const id of DOJO_IDS)for(const path of [dojoImage(id),dojoMusic(id)])assert.ok(existsSync(new URL('../public'+path,import.meta.url)));
 for(const copy of Object.values(dojoCopy)){assert.deepEqual(Object.keys(copy).sort(),Object.keys(dojoCopy.en).sort());assert.equal(copy.belts.length,9);assert.equal(copy.names.length,5);assert.equal(copy.places.length,5);}
});
