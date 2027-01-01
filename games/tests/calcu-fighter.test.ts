import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fighterQuestions,fighterScore,replayFighter,FIGHTER_LEVELS,FIGHTER_LIMITS} from '../src/lib/calcu-fighter-engine.ts';
import {fighterCopy} from '../src/lib/calcu-fighter-copy.ts';
test('client and backend use byte-identical maths and scoring rules',()=>{
 assert.equal(readFileSync(new URL('../src/lib/calcu-fighter-engine.ts',import.meta.url),'utf8'),readFileSync(new URL('../../backend/src/calcu-fighter-engine.ts',import.meta.url),'utf8'));
});
for(const level of FIGHTER_LEVELS)test(level+': ten deterministic, distinct questions with four distinct nonnegative choices and exact arithmetic',()=>{
 const positions=new Set<number>();
 for(let seed=0;seed<500;seed++){
  const questions=fighterQuestions(seed,level);assert.deepEqual(questions,fighterQuestions(seed,level));assert.equal(questions.length,10);assert.equal(new Set(questions.map(q=>q.a+q.op+q.b)).size,10);
  for(const q of questions){assert.equal(q.choices.length,4);assert.equal(new Set(q.choices).size,4);assert.ok(q.choices.includes(q.value));assert.ok(q.choices.every(v=>Number.isSafeInteger(v)&&v>=0));positions.add(q.choices.indexOf(q.value));
   assert.equal(q.value,q.op==='+'?q.a+q.b:q.op==='−'?q.a-q.b:q.op==='×'?q.a*q.b:q.a/q.b);assert.ok(Number.isInteger(q.value)&&q.value>=0);
   if(level==='easy'){assert.ok(['+','−'].includes(q.op));assert.ok(q.a<=20&&q.b<=20&&q.value<=20);}
   if(q.op==='÷')assert.ok(q.b>0);
  }
 }assert.equal(positions.size,4);
});
test('accuracy decides score, ties are draws, every answer is replay-validated and timeouts consume the full allowance',()=>{
 const questions=fighterQuestions(42,'medium'),answers=questions.map(q=>({choice:q.value,ms:1000}));
 assert.deepEqual(fighterScore(questions,answers),{correct:10,points:1000,responseMs:10000,outcome:'win'});
 assert.equal(replayFighter(42,'medium',answers).correct,10);
 const draw=answers.map((a,i)=>i<5?a:{choice:null,ms:FIGHTER_LIMITS.medium});assert.equal(replayFighter(42,'medium',draw).outcome,'draw');
 assert.equal(replayFighter(42,'medium',answers.map(()=>({choice:null,ms:FIGHTER_LIMITS.medium}))).outcome,'lose');
 for(const input of [null,answers.slice(0,9),[...answers,answers[0]],answers.map(a=>({...a,name:'child'})),answers.map(a=>({...a,ms:0})),answers.map(a=>({...a,ms:Infinity})),answers.map(a=>({...a,ms:1.5})),answers.map(a=>({...a,ms:16001})),answers.map(a=>({...a,choice:-1})),answers.map(a=>({...a,choice:null}))])assert.throws(()=>replayFighter(42,'medium',input));
});
test('all four language dictionaries expose the complete menu and no prototype label',()=>{
 for(const lang of ['de','en','es','fr'] as const){const copy=fighterCopy[lang];assert.deepEqual(Object.keys(copy).sort(),Object.keys(fighterCopy.en).sort());for(const value of Object.values(copy)){assert.ok(value.trim());assert.ok(!/prototyp|prototype|18\+/.test(value));}}
});
