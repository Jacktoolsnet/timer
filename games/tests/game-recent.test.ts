import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readRecentRuns,validRecentRun,type RecentRun} from '../src/lib/game-recent.ts';
const run:RecentRun={board:{game:'jackdoku',mode:'random',track:'hard',ruleset:'sudoku-v1'},rank:144,publishedAt:'2027-01-01T10:00:00.000Z',elapsedMs:240000,checks:2,hints:0};
test('recent reads accept mixed boards and repeated rank values without requiring a selection or identity',async()=>{
 let called=false;const entries=[run,{...run,board:{...run.board,mode:'daily',day:'2026-12-31'},publishedAt:'2027-01-01T09:00:00.000Z'}];
 const result=await readRecentRuns('https://backend.example/','doku',async(input,init)=>{
  called=true;assert.equal(String(input),'https://backend.example/api/v1/games/doku/recent/');assert.equal(init?.method,'GET');assert.equal(init?.credentials,'omit');assert.equal(init?.referrerPolicy,'no-referrer');assert.equal(init?.body,undefined);return Response.json({entries});
 });assert.equal(called,true);assert.deepEqual(result,entries);
});
test('recent validation rejects broken metrics, boards, days, dates, ordering and unbounded responses',async()=>{
 assert.equal(validRecentRun(run,'doku'),true);assert.equal(validRecentRun({...run,checks:-1},'doku'),false);assert.equal(validRecentRun({...run,publishedAt:'not-a-date'},'doku'),false);assert.equal(validRecentRun({...run,board:{...run.board,mode:'daily'}},'doku'),false);assert.equal(validRecentRun(run,'racer'),false);
 for(const entries of [[{...run,rank:0}],Array(11).fill(run),[{...run,publishedAt:'2026-12-30T10:00:00.000Z'},run]])await assert.rejects(readRecentRuns('','doku',async()=>Response.json({entries})));
 await assert.rejects(readRecentRuns('','doku',async()=>Response.json({}, {status:503})));
 assert.deepEqual(await readRecentRuns('','doku',async()=>Response.json({entries:[]})),[]);
});
