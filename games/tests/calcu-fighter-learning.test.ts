import test from 'node:test';
import assert from 'node:assert/strict';
import {DOJO_IDS,dojoProgress,dojoLearn,dojoRestart,dojoLearning,dojoCanExamine,dojoUnlocked,dojoComplete,dojoTrainingQuestions,mergeDojoProgress,dojoQuestions,dojoPreparedExamQuestions} from '../src/lib/calcu-fighter-dojos.ts';
import {DOJO_CURRICULUM,DOJO_LEGACY_CURRICULUM,DOJO_COUNTS,dojoCurriculum,dojoLegacyCurriculum,sameDojoTask,dojoLearningQuestion} from '../src/lib/calcu-fighter-curriculum.ts';
import {dojoSessionData,dojoSession} from '../src/lib/calcu-fighter-dojo-session.ts';
for(const id of DOJO_IDS)test(`${id}: fixed banks grow at every belt, contain unique exact arithmetic and no repeated base tasks`,()=>{
 const seen=new Set<string>();let count=0;
 for(let belt=0;belt<9;belt++){
  const tasks=dojoCurriculum(id,belt);assert.equal(tasks.length,DOJO_COUNTS[id][belt]);assert.ok(tasks.length>count);count=tasks.length;
  for(const task of tasks){assert.ok(!seen.has(task.taskId));seen.add(task.taskId);assert.ok(task.a>0&&task.b>0);assert.equal(task.result,task.op==='+'?task.a+task.b:task.op==='−'?task.a-task.b:task.op==='×'?task.a*task.b:task.a/task.b);assert.ok(Number.isInteger(task.result)&&task.result>=0);}
  for(const seed of [0,5,0xffffffff]){const questions=dojoQuestions(seed,id,belt);assert.equal(questions.length,10);assert.equal(new Set(questions.map(q=>q.taskId)).size,10);}
 }
});
test('all 100 positive addition tasks up to 20 appear exactly once, with swapped operands counted once',()=>{
 const tasks=[0,1,2].flatMap(b=>[...dojoCurriculum('plus',b)]);assert.equal(tasks.length,100);
 for(let a=1;a<=20;a++)for(let b=a;b<=20-a;b++)assert.equal(tasks.filter(t=>t.a===a&&t.b===b).length,1);
 assert.equal([0,1,2].flatMap(b=>[...dojoCurriculum('multiply',b)]).length,35);
 assert.equal([0,1,2].flatMap(b=>[...dojoCurriculum('minus',b)]).length,210);
 assert.equal([0,1,2].flatMap(b=>[...dojoCurriculum('divide',b)]).length,66);
});
test('success counts once, wrong tasks return later, progress merges across tabs and 100% is required for the exam',()=>{
 let progress=dojoProgress(null);const first=dojoTrainingQuestions(1,'plus',0,progress);assert.equal(new Set(dojoTrainingQuestions(1,'mixed',0,progress).map(q=>q.op)).size,4);assert.equal(first.length,10);assert.equal(dojoComplete(progress,'plus',0,true,10).promoted,false);
 progress=dojoLearn(progress,'plus',0,first[0].taskId,false,1);assert.equal(dojoLearning(progress,'plus',0).done,0);assert.ok(!dojoTrainingQuestions(2,'plus',0,progress).slice(0,3).some(q=>q.taskId===first[0].taskId));
 progress=dojoLearn(progress,'plus',0,first[1].taskId,true,2);progress=dojoLearn(progress,'plus',0,first[1].taskId,true,3);assert.equal(dojoLearning(progress,'plus',0).done,1);
 const other=dojoLearn(dojoProgress(null),'plus',0,first[2].taskId,true,4);progress=mergeDojoProgress(progress,other);assert.equal(dojoLearning(progress,'plus',0).done,2);
 const bank=dojoCurriculum('plus',0);for(const task of bank.slice(0,-1))progress=dojoLearn(progress,'plus',0,task.taskId,true,5);assert.equal(dojoLearning(progress,'plus',0).percent,95);assert.equal(dojoCanExamine(progress,'plus',0),false);
 progress=dojoLearn(progress,'plus',0,bank.at(-1)!.taskId,true,6);assert.deepEqual(dojoLearning(progress,'plus',0),{done:20,total:20,percent:100,ready:true});assert.ok(dojoCanExamine(progress,'plus',0));
 assert.equal(dojoComplete(progress,'plus',0,true,7).promoted,false);assert.equal(dojoLearning(progress,'plus',0).percent,100);const passed=dojoComplete(progress,'plus',0,true,8).progress;assert.equal(passed.passed.plus,0);assert.equal(dojoLearning(passed,'plus',1).percent,0);assert.equal(dojoLearning(passed,'minus',0).percent,0);
 let retry=dojoProgress(null);for(const task of bank.slice(0,-1))retry=dojoLearn(retry,'plus',0,task.taskId,true,1);retry=dojoLearn(retry,'plus',0,bank.at(-1)!.taskId,false,2);const later=dojoTrainingQuestions(1,'plus',0,retry);assert.ok(later.findIndex(q=>q.taskId===bank.at(-1)!.taskId)>=3);
 const migrated=dojoProgress({version:2,passed:{plus:2}});for(let belt=0;belt<=2;belt++)assert.equal(dojoLearning(migrated,'plus',belt).percent,100);
 const corrupt=dojoProgress({version:3,passed:{},solved:{'plus:0':['unknown',bank[0].taskId,bank[0].taskId]}});assert.equal(dojoLearning(corrupt,'plus',0).done,1);
});
test('partial and completed sessions survive JSON roundtrips without replaying answered questions; malformed snapshots are rejected',()=>{
 let progress=dojoProgress(null);const dojo={id:'plus' as const,belt:0,exam:false},seed=27,questions=dojoTrainingQuestions(seed,dojo.id,dojo.belt,progress),answers=questions.slice(0,3).map(q=>({choice:q.value,ms:123}));
 for(const q of questions.slice(0,3))progress=dojoLearn(progress,'plus',0,q.taskId,true,1);
 const raw=JSON.parse(JSON.stringify(dojoSessionData(seed,dojo,questions,answers))),restored=dojoSession(raw,dojoProgress(JSON.parse(JSON.stringify(progress))))!;assert.equal(restored.answers.length,3);assert.deepEqual(restored.questions,questions);assert.deepEqual(restored.questions[3],questions[3]);
 assert.equal(dojoSession({...raw,taskIds:['not-a-task']},progress),null);assert.equal(dojoSession({...raw,answers:[{choice:-99,ms:1}]},progress),null);assert.equal(dojoSession({...raw,curriculum:'unknown'},progress),null);assert.equal(dojoSession({...raw,dojo:{...dojo,exam:true}},progress),null);
 const completed=dojoSessionData(seed,dojo,questions,questions.map(q=>({choice:q.value,ms:1})));assert.equal(dojoSession(completed,progress)!.answers.length,10);
 const partial=dojoTrainingQuestions(42,'plus',0,progress);for(const [i,q] of partial.entries())assert.deepEqual(q,dojoLearningQuestion(42,dojoCurriculum('plus',0).find(t=>t.taskId===q.taskId)!,i,0));
});

test('exam announcement and award snapshots survive reload, reject invalid phases, and never award a belt twice',()=>{
 let progress=dojoProgress(null);for(const q of dojoCurriculum('plus',0))progress=dojoLearn(progress,'plus',0,q.taskId,true,1);
 const dojo={id:'plus' as const,belt:0,exam:true},questions=dojoQuestions(42,'plus',0),answers=questions.map(q=>({choice:q.value,ms:1}));
 const intro=dojoSessionData(42,dojo,questions,[],'exam-intro');assert.equal(dojoSession(JSON.parse(JSON.stringify(intro)),progress)!.stage,'exam-intro');assert.equal(dojoSession({...intro,answers:answers.slice(0,1)},progress),null);
 const award=dojoSessionData(42,dojo,questions,answers,'ceremony');assert.equal(dojoSession(award,progress)!.stage,'ceremony');const earned=dojoComplete(progress,'plus',0,true,10).progress;
 assert.equal(dojoSession(JSON.parse(JSON.stringify(award)),earned)!.stage,'ceremony');assert.equal(dojoComplete(earned,'plus',0,true,10).promoted,false);
 assert.equal(dojoSession({...award,stage:'invented'},earned),null);assert.equal(dojoSession({...award,answers:answers.slice(0,8)},earned),null);assert.equal(dojoSession({...award,dojo:{...dojo,exam:false}},earned),null);
});


test('the referee evaluation and one-second gap persist only after an exam answer, without awarding extra points',()=>{
 let progress=dojoProgress(null);for(const q of dojoCurriculum('plus',0))progress=dojoLearn(progress,'plus',0,q.taskId,true,1);
 const dojo={id:'plus' as const,belt:0,exam:true},questions=dojoQuestions(9,'plus',0),answers=[{choice:questions[0].value,ms:100}];
 for(const stage of ['judging','round-gap'] as const){const raw=dojoSessionData(9,dojo,questions,answers,stage),saved=dojoSession(JSON.parse(JSON.stringify(raw)),progress)!;assert.equal(saved.stage,stage);assert.deepEqual(saved.answers,answers);assert.equal(dojoSession({...raw,answers:[]},progress),null);assert.equal(dojoSession({...raw,dojo:{...dojo,exam:false}},progress),null);}
});


test('restarting an earned belt resets only its learning counter, never belts, unlocks or another bank',()=>{
 const earned=dojoProgress({version:2,passed:{plus:2,minus:1}}),old=JSON.parse(JSON.stringify(earned));
 let progress=dojoRestart(earned,'plus',0,100);
 assert.deepEqual(earned,old);assert.equal(dojoLearning(progress,'plus',0).done,0);assert.equal(dojoLearning(progress,'plus',0).percent,0);assert.equal(dojoUnlocked(progress,'plus'),3);assert.deepEqual(progress.passed,earned.passed);assert.deepEqual(progress.belts,earned.belts);
 assert.equal(dojoLearning(progress,'plus',1).percent,100);assert.equal(dojoLearning(progress,'minus',0).percent,100);assert.equal(dojoCanExamine(progress,'plus',0),false);
 const questions=dojoTrainingQuestions(1,'plus',0,progress);assert.equal(questions.length,10);
 progress=dojoLearn(progress,'plus',0,questions[0].taskId,false,101);assert.equal(dojoLearning(progress,'plus',0).done,0);
 progress=dojoLearn(progress,'plus',0,questions[1].taskId,true,102);progress=dojoLearn(progress,'plus',0,questions[1].taskId,true,103);assert.equal(dojoLearning(progress,'plus',0).done,1);
 progress=dojoProgress(JSON.parse(JSON.stringify(progress)));assert.equal(dojoLearning(progress,'plus',0).done,1);assert.equal(progress.passed.plus,2);
 const session=dojoSessionData(1,{id:'plus',belt:0,exam:false},questions,[{choice:questions[0].choices.find(v=>v!==questions[0].value)!,ms:100},{choice:questions[1].value,ms:100}]);assert.equal(dojoSession(JSON.parse(JSON.stringify(session)),progress)!.answers.length,2);
});
test('old storage cannot resurrect solved tasks after a restart; current attempts still merge and repeated resets are monotonic',()=>{
 const old=dojoProgress({version:1,belts:{plus:2,minus:1}}),reset=dojoRestart(old,'plus',0,100);
 for(const merged of [mergeDojoProgress(reset,old),mergeDojoProgress(old,reset)]){assert.equal(dojoLearning(merged,'plus',0).done,0);assert.equal(dojoLearning(merged,'plus',1).percent,100);assert.equal(merged.passed.plus,2);}
 const bank=dojoCurriculum('plus',0),a=dojoLearn(reset,'plus',0,bank[0].taskId,true,101),b=dojoLearn(reset,'plus',0,bank[1].taskId,true,102),current=mergeDojoProgress(a,b);assert.equal(dojoLearning(current,'plus',0).done,2);
 const next=dojoRestart(current,'plus',0,50);assert.ok(next.restarts['plus:0']>current.activity['plus:0'].at);
 for(const merged of [mergeDojoProgress(current,next),mergeDojoProgress(next,current)]){assert.equal(dojoLearning(merged,'plus',0).done,0);assert.deepEqual(merged.activity['plus:0'],{cursor:0,recent:[],at:next.restarts['plus:0']});}
 let learned=reset;for(let block=0;block<2;block++){for(const q of dojoTrainingQuestions(block,'plus',0,learned))learned=dojoLearn(learned,'plus',0,q.taskId,true,200+block);learned=mergeDojoProgress(dojoProgress(JSON.parse(JSON.stringify(learned))),old);assert.equal(dojoLearning(learned,'plus',0).done,(block+1)*10);}
 assert.equal(dojoLearning(learned,'plus',0).ready,true);assert.equal(dojoCanExamine(learned,'plus',0),false);
});
test('restarting unfinished training resets exam preparation but resuming and completing its new attempt still unlock the exam normally',()=>{
 let progress=dojoProgress(null);const bank=dojoCurriculum('plus',0);for(const q of bank)progress=dojoLearn(progress,'plus',0,q.taskId,true,10);assert.ok(dojoCanExamine(progress,'plus',0));
 const old=progress;progress=dojoRestart(progress,'plus',0,100);progress=mergeDojoProgress(progress,old);assert.equal(dojoCanExamine(progress,'plus',0),false);assert.equal(dojoLearning(progress,'plus',0).done,0);
 for(const q of bank)progress=dojoLearn(progress,'plus',0,q.taskId,true,101);assert.ok(dojoCanExamine(dojoProgress(JSON.parse(JSON.stringify(progress))),'plus',0));assert.equal(dojoComplete(progress,'plus',0,true,8).progress.passed.plus,0);
});
test('restart metadata is bounded, validates known banks and never makes a locked belt selectable',()=>{
 const empty=dojoProgress(null);for(const belt of [-1,1,1.5,9,NaN])assert.equal(dojoRestart(empty,'plus',belt,10),empty);
 const clean=dojoProgress({version:3,restarts:{'plus:0':NaN,'minus:0':-1,'mixed:0':Infinity,unknown:100,'plus:99':100},passed:{}});assert.deepEqual(clean,empty);
 const reset=dojoRestart(empty,'plus',0,NaN);assert.ok(Number.isSafeInteger(reset.restarts['plus:0']));assert.ok(reset.restarts['plus:0']>0);assert.equal(dojoUnlocked(dojoProgress(JSON.parse(JSON.stringify(reset))),'plus'),0);
});


const identity=(task:{a:number;b:number;op:string;result:number})=>task.op==='×'?task.a===1||task.b===1:task.op==='÷'?task.b===1||task.result===1:false;
const exercise=(task:{a:number;b:number;op:string;result:number;missing:string;value:number})=>JSON.stringify([task.a,task.op,task.b,task.result,task.missing,task.value]);
test('beginner multiplication and division mix identities with genuine calculations throughout all three early belts',()=>{
 const white=dojoCurriculum('multiply',0);assert.equal(white.filter(task=>!identity(task)).length,5);assert.equal(new Set(white.map(task=>task.a)).size,3);assert.ok(white.slice(0,4).some(task=>task.a===2&&task.b===2));
 assert.equal(dojoCurriculum('divide',0).filter(task=>!identity(task)).length,7);
 for(const id of ['multiply','divide','mixed'] as const)for(let belt=0;belt<3;belt++)for(const op of id==='mixed'?['×','÷']:id==='multiply'?['×']:['÷']){
  const tasks=dojoCurriculum(id,belt).filter(task=>task.op===op);assert.ok(tasks.some(task=>identity(task)));assert.ok(tasks.filter(task=>!identity(task)).length>=Math.floor(tasks.length/3));let streak=0;
  for(const task of tasks){streak=identity(task)?streak+1:0;assert.ok(streak<=2,`${id}/${belt}: identities must not form a long run`);}
 }
});
test('every exam in every dojo uses only the exact exercises actually solved during preparation, including missing-operand forms',()=>{
 for(const id of DOJO_IDS)for(let belt=0;belt<9;belt++){
  let progress=dojoProgress({version:2,passed:{[id]:belt-1}}),blocks=0,missed=false;const trained=new Set<string>();assert.deepEqual(dojoPreparedExamQuestions(42,id,belt,progress),[]);
  while(!dojoLearning(progress,id,belt).ready){
   assert.ok(blocks<100);const questions=dojoTrainingQuestions(blocks++,id,belt,progress);assert.ok(questions.length);
   for(const question of questions){const correct=missed;missed=true;progress=dojoLearn(progress,id,belt,question.taskId,correct,blocks);if(correct)trained.add(exercise(question));}
   if(!dojoLearning(progress,id,belt).ready)assert.deepEqual(dojoPreparedExamQuestions(42,id,belt,progress),[]);
  }
  for(let seed=0;seed<30;seed++){const questions=dojoPreparedExamQuestions(seed,id,belt,progress);assert.equal(questions.length,10);for(const question of questions)assert.ok(trained.has(exercise(question)),`${id}/${belt}: untrained exam exercise`);}
 }
});
test('the runtime exam entry point rejects incomplete or forged solved-ID lists even if their length looks complete',()=>{
 let progress=dojoProgress(null);const bank=dojoCurriculum('multiply',0);for(const task of bank)progress=dojoLearn(progress,'multiply',0,task.taskId,true,1);assert.equal(dojoPreparedExamQuestions(1,'multiply',0,progress).length,10);
 const forged={...progress,solved:{...progress.solved,'multiply:0':[...bank.slice(1).map(task=>task.taskId),'not-trained']}};assert.equal(dojoLearning(forged,'multiply',0).ready,true);assert.deepEqual(dojoPreparedExamQuestions(1,'multiply',0,forged),[]);
});
test('legacy preparation migrates only matching exercises/forms, retains earned belts and cannot unlock an exam with new tasks',()=>{
 const old=dojoLegacyCurriculum('multiply',0),current=dojoCurriculum('multiply',0),raw={version:3,passed:{multiply:-1,minus:2},solved:{'multiply:0':old.map(task=>task.taskId)},activity:{'multiply:0':{cursor:0,recent:[old[8].taskId,old[1].taskId],at:100}}};
 const progress=dojoProgress(raw);assert.equal(progress.curriculum,DOJO_CURRICULUM);assert.equal(dojoLearning(progress,'multiply',0).done,6);assert.equal(progress.passed.minus,2);assert.equal(dojoCanExamine(progress,'multiply',0),false);assert.deepEqual(dojoPreparedExamQuestions(1,'multiply',0,progress),[]);assert.ok(progress.activity['multiply:0'].recent.every(id=>current.some(task=>task.taskId===id)));
 assert.deepEqual(dojoProgress(JSON.parse(JSON.stringify(progress))),progress);
 const earned=dojoProgress({...raw,passed:{...raw.passed,multiply:0}});assert.equal(earned.passed.multiply,0);assert.equal(dojoUnlocked(earned,'multiply'),1);assert.equal(dojoLearning(earned,'multiply',0).percent,100);
 const legacy=dojoLegacyCurriculum('multiply',2),changed=dojoCurriculum('multiply',2).find(task=>legacy.some(old=>old.taskId===task.taskId&&!sameDojoTask(task,old)))!;assert.ok(changed);
 const partial=dojoProgress({version:3,passed:{multiply:1},solved:{'multiply:2':[changed.taskId]}});assert.equal(dojoLearning(partial,'multiply',2).done,0);
});
test('compatible old sessions keep answer choices; changed banks safely resume as learning and never re-award a finished belt',()=>{
 const seed=19,old=dojoLegacyCurriculum('multiply',0),questions=old.map((task,i)=>dojoLearningQuestion(seed,task,i,0)),raw={version:1,curriculum:DOJO_LEGACY_CURRICULUM,seed,dojo:{id:'multiply' as const,belt:0,exam:true},taskIds:questions.map(task=>task.taskId),answers:[{choice:questions[0].value,ms:100}],stage:'judging'};
 const progress=dojoProgress({version:3,passed:{},solved:{'multiply:0':old.map(task=>task.taskId)}}),restored=dojoSession(raw,progress)!;assert.ok(restored);assert.equal(restored.dojo.exam,false);assert.equal(restored.stage,undefined);assert.deepEqual(restored.answers,[]);for(const task of restored.questions)assert.ok(dojoCurriculum('multiply',0).some(current=>sameDojoTask(task,current)));
 const earned=dojoProgress({version:2,passed:{multiply:0}}),award=dojoSession({...raw,stage:'ceremony',answers:questions.map(task=>({choice:task.value,ms:100}))},earned)!;assert.deepEqual(award.dojo,{id:'multiply',belt:1,exam:false});assert.equal(earned.passed.multiply,0);
 const plus=dojoLegacyCurriculum('plus',0).slice(0,10).map((task,i)=>dojoLearningQuestion(seed,task,i,0)),compatible=dojoSession({version:1,curriculum:DOJO_LEGACY_CURRICULUM,seed,dojo:{id:'plus',belt:0,exam:false},taskIds:plus.map(task=>task.taskId),answers:[{choice:plus[0].value,ms:100}]},dojoProgress(null))!;assert.deepEqual(compatible.questions,plus);assert.equal(compatible.answers.length,1);
 assert.equal(dojoSession({...raw,stage:'invalid'},progress),null);assert.equal(dojoSession({...raw,answers:[{choice:999999,ms:1}]},progress),null);
});
test('addition/subtraction and all higher belts keep their previous exercise definitions unchanged',()=>{
 for(const id of DOJO_IDS)for(let belt=id==='plus'||id==='minus'?0:3;belt<9;belt++)assert.deepEqual(dojoCurriculum(id,belt),dojoLegacyCurriculum(id,belt));
});
