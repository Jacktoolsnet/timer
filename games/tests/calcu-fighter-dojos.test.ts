import test from 'node:test';
import assert from 'node:assert/strict';
import {DOJO_IDS,BELT_COLORS,dojoQuestions,dojoEquation,dojoLimit,dojoProgress,mergeDojoProgress,dojoUnlocked,dojoCanSelect,dojoCanExamine,dojoLearn,dojoComplete,dojoImage,dojoMusic} from '../src/lib/calcu-fighter-dojos.ts';
import {dojoCopy} from '../src/lib/calcu-fighter-dojo-copy.ts';
import {dojoCurriculum} from '../src/lib/calcu-fighter-curriculum.ts';
import {existsSync} from 'node:fs';
for(const id of DOJO_IDS)test(`${id}: all nine belts have bounded exact arithmetic and unambiguous missing operands at Orange, Violet and Black`,()=>{
 for(let belt=0;belt<9;belt++)for(let seed=0;seed<60;seed++){
  const questions=dojoQuestions(seed,id,belt),max=dojoLimit(belt);assert.equal(questions.length,10);assert.deepEqual(questions,dojoQuestions(seed,id,belt));
  assert.equal(questions.filter(q=>q.missing!=='result').length,[2,5,8].includes(belt)?5:0);
  if(id==='mixed')assert.equal(new Set(questions.map(q=>q.op)).size,4);
  for(const q of questions){
   for(const n of [q.a,q.b,q.result,q.value,...q.choices])assert.ok(Number.isInteger(n)&&n>=0&&n<=max);
   assert.equal(new Set(q.choices).size,4);assert.ok(q.choices.includes(q.value));assert.equal(q.result,q.op==='+'?q.a+q.b:q.op==='−'?q.a-q.b:q.op==='×'?q.a*q.b:q.a/q.b);
   assert.equal((dojoEquation(q).match(/\?/g)??[]).length,1);assert.ok(!dojoEquation(q).includes('x'));
   if(q.op==='÷')assert.ok(q.b>0);if(q.missing!=='result'){assert.ok(dojoEquation(q).indexOf('?')<dojoEquation(q).indexOf('='));if(q.op==='×')assert.ok(q.a>0&&q.b>0);if(q.op==='÷')assert.ok(q.result>0);}
   assert.ok(!dojoEquation(q,true).includes('x'));assert.ok(!dojoEquation(q,true).includes('?'));
  }
 }
});
test('White is the entry level; only passing an exam unlocks the next colour, independently per dojo',()=>{
 let progress=dojoProgress(null);assert.deepEqual(Object.values(progress.belts),[0,0,0,0,0]);assert.deepEqual(Object.values(progress.passed),[-1,-1,-1,-1,-1]);
 assert.ok(dojoCanSelect(progress,'plus',0));assert.equal(dojoCanSelect(progress,'plus',1),false);
 assert.equal(dojoComplete(progress,'plus',0,true,7).promoted,false);assert.equal(dojoComplete(progress,'plus',1,true,10).promoted,false);assert.equal(dojoComplete(progress,'plus',0,false,10).promoted,false);
 for(let belt=0;belt<=8;belt++){
  assert.equal(dojoCanExamine(progress,'plus',belt),false);for(const task of dojoCurriculum('plus',belt))progress=dojoLearn(progress,'plus',belt,task.taskId,true,100);assert.ok(dojoCanExamine(progress,'plus',belt));
  const done=dojoComplete(progress,'plus',belt,true,8);assert.ok(done.promoted);progress=done.progress;
  assert.equal(progress.belts.plus,belt);assert.equal(progress.passed.plus,belt);assert.equal(progress.passed.minus,-1);assert.equal(dojoUnlocked(progress,'plus'),Math.min(8,belt+1));
  for(let rank=0;rank<=8;rank++)assert.equal(dojoCanSelect(progress,'plus',rank),rank<=belt+1);
  assert.equal(dojoComplete(progress,'plus',belt,true,10).promoted,false);
 }
 assert.equal(dojoComplete(progress,'plus',9,true,10).promoted,false);assert.equal(dojoComplete(progress,'plus',8,true,0).progress.belts.plus,8);
 const other=dojoProgress({version:1,belts:{plus:2,minus:4}});assert.deepEqual(mergeDojoProgress(progress,other).belts,{plus:8,minus:4,multiply:0,divide:0,mixed:0});
 for(const rank of [-1,1.5,9,NaN])assert.equal(dojoCanSelect(progress,'plus',rank),false);
});
test('legacy earned belts migrate without relocking; White exam progress persists and invalid data cannot unlock colours',()=>{
 const old=dojoProgress({version:1,belts:{plus:0,minus:1,multiply:2,divide:8,mixed:4}});
 assert.equal(old.version,3);assert.deepEqual(old.belts,{plus:0,minus:1,multiply:2,divide:8,mixed:4});assert.deepEqual(old.passed,{plus:-1,minus:1,multiply:2,divide:8,mixed:4});
 let prepared=old;for(const task of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,task.taskId,true,100);const white=dojoComplete(prepared,'plus',0,true,8).progress;assert.equal(dojoUnlocked(dojoProgress(JSON.parse(JSON.stringify(white))),'plus'),1);assert.equal(mergeDojoProgress(white,old).passed.plus,0);
 const empty=dojoProgress(null);assert.deepEqual(dojoProgress({version:1,belts:{plus:-1,minus:99,mixed:3.5}}),empty);assert.deepEqual(dojoProgress({version:2,passed:{plus:99,minus:2.5},belts:{plus:8,minus:8}}),empty);
});
test('five scenery/music sets and complete translated menus are available; headband has nine belt colours',()=>{
 assert.equal(BELT_COLORS.length,9);assert.equal(new Set(DOJO_IDS.map(dojoImage)).size,5);assert.equal(new Set(DOJO_IDS.map(dojoMusic)).size,5);
 for(const id of DOJO_IDS)for(const path of [dojoImage(id),dojoMusic(id)])assert.ok(existsSync(new URL('../public'+path,import.meta.url)));
 for(const copy of Object.values(dojoCopy)){assert.deepEqual(Object.keys(copy).sort(),Object.keys(dojoCopy.en).sort());assert.equal(copy.belts.length,9);assert.equal(copy.names.length,5);assert.equal(copy.places.length,5);}
});
