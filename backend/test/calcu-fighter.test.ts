import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calcuLevel,calcuResult} from '../src/calcu-fighter.js';
import {fighterQuestions} from '../src/calcu-fighter-engine.js';
test('CalcuFighter validates separate belt levels and recomputes all public metrics from the original question seed',()=>{
 for(const level of ['easy','medium','hard'] as const){assert.equal(calcuLevel(level),level);const q=fighterQuestions(4711,level),answers=q.map(q=>({choice:q.value,ms:1200}));assert.equal(calcuResult(4711,level,answers).correct,10);assert.equal(calcuResult(4711,level,answers).responseMs,12000);}
 for(const level of ['easy; DROP TABLE','practice','',null,1,{},'hard '])assert.throws(()=>calcuLevel(level));
 for(const value of [{correct:10,points:999999,responseMs:1},[],null,Array(10).fill({choice:9999,ms:1}),Array(10).fill({choice:null,ms:100})])assert.throws(()=>calcuResult(4711,'easy',value));
});
