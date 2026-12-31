import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,createPuzzle,serialize,restore,undo,enter} from '../src/lib/jackdoku-engine.ts';
import {dokuGivens} from '../../backend/src/doku-puzzle.ts';
import {createDokuLeaderboardApi,formatDokuTime,dokuBoard,dokuFinalResult,dokuTier} from '../src/lib/doku-leaderboard.ts';
test('immutable backend Sudoku bank and transformation match the live puzzle for every difficulty',()=>{
 for(const difficulty of ['easy','medium','hard'] as const)for(const seed of [0,1,2,3,42,99,653,0xffffffff])assert.deepEqual(dokuGivens(difficulty,seed),createPuzzle(difficulty,seed).givens);
});
test('only complete valid runs produce results; old auto-notes assistance cannot appear as clean',()=>{
 const run=createRun('easy',42);assert.equal(dokuFinalResult(run),null);run.values=[...run.solution];run.elapsed=360000;
 assert.deepEqual(dokuFinalResult(run),{elapsedMs:360000,checks:0,hints:0,solution:run.solution.join('')});
 run.autoNotes=1;assert.equal(dokuFinalResult(run),null);run.autoNotes=0;run.hints=1.5;assert.equal(dokuFinalResult(run),null);
 assert.equal(dokuTier({elapsedMs:1,checks:0,hints:0}),0);assert.equal(dokuTier({elapsedMs:1,checks:2,hints:0}),1);assert.equal(dokuTier({elapsedMs:1,checks:0,hints:1}),2);
});
test('ticket, published ID and irreversible assistance survive reload/undo; malformed metadata is discarded',()=>{
 const run=createRun('medium',42),cell=run.givens.findIndex(v=>!v);enter(run,cell,run.solution[cell]);run.hints=2;run.checks=3;run.ranking={ruleset:'sudoku-v1',ticket:'a'.repeat(64),offered:true,runId:'aaaaaaaa-0000-0000-0000-000000000001'};
 const saved=restore(serialize(run))!;assert.deepEqual(saved.ranking,run.ranking);undo(saved);assert.equal(saved.hints,2);assert.equal(saved.checks,3);
 const invalid=JSON.parse(serialize(run));invalid.ranking.ticket='bad';assert.equal(restore(JSON.stringify(invalid))!.ranking,undefined);
});
test('Doku API is anonymous, preview sends metrics only and submission alone sends completion proof',async()=>{
 const calls:{url:string;init:RequestInit}[]=[],entry={rank:1,elapsedMs:60000,checks:0,hints:0,tier:0,isOwn:true};
 const api=createDokuLeaderboardApi('https://backend.example/',(async(url,init={})=>{calls.push({url:String(url),init});return new Response(JSON.stringify(String(url).includes('tickets')?{ticket:'a'.repeat(64)}:String(url).includes('preview')?{rank:1,entries:[entry]}:String(url).includes('runs')?{runId:'aaaaaaaa-0000-0000-0000-000000000001'}:{entries:[entry],ownRun:entry}));}) as typeof fetch);
 assert.equal(await api.start('hard',42),'a'.repeat(64));assert.deepEqual(JSON.parse(String(calls[0].init.body)),{board:dokuBoard('hard'),seed:42});
 await api.preview('hard','week',entry);const preview=JSON.parse(String(calls[1].init.body));assert.equal(preview.solution,undefined);assert.equal(preview.ticket,undefined);
 await api.list('hard','month','aaaaaaaa-0000-0000-0000-000000000001');assert.match(calls[2].url,/track=hard/);assert.match(calls[2].url,/period=month/);
 await api.submit('a'.repeat(64),{elapsedMs:60000,checks:0,hints:0,solution:'1'.repeat(81)});assert.match(calls[3].url,/runs\/$/);
 for(const call of calls){assert.equal(call.init.credentials,'omit');assert.equal(call.init.referrerPolicy,'no-referrer');}
 const offline=createDokuLeaderboardApi('',(async()=>{throw Error('offline');}) as typeof fetch);assert.equal(await offline.start('easy',1),null);
 const invalid=createDokuLeaderboardApi('',(async()=>new Response(JSON.stringify({rank:1,entries:[{...entry,tier:2}],ownRun:null}))) as typeof fetch);await assert.rejects(()=>invalid.preview('easy','all',entry));await assert.rejects(()=>invalid.list('easy','today'));
});

test('ranking time rounds across minute boundaries consistently in localized hundredths',()=>{
 assert.equal(formatDokuTime(59999,'en'),'1:00.00');assert.equal(formatDokuTime(60001,'de'),'1:00,00');assert.equal(formatDokuTime(1000,'en'),'0:01.00');assert.equal(formatDokuTime(86400000,'fr'),'1440:00,00');
});
