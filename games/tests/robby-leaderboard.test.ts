import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRobbyLeaderboardApi,robbyBoard,robbyFinalResult,robbyOwnStep,ROBBY_RULESET} from '../src/lib/robby-leaderboard.ts';
import {newRobby,robbyLevelRows,ROBBY_LEVEL_COUNT,ROBBY_TICK} from '../src/lib/robby-engine.ts';
import {robbyBoardCopy} from '../src/lib/robby-board-copy.ts';
const result={points:800,steps:80,elapsedMs:18000},entry={...result,rank:1,isOwn:false};
test('Robby API reuses Company routes, anonymous credentials and isolated level/version boards',async()=>{
 const calls:{url:string;init:RequestInit}[]=[];
 const api=createRobbyLeaderboardApi('https://backend.example/',(async(url,init={})=>{calls.push({url:String(url),init});return new Response(JSON.stringify({ticket:'a'.repeat(64)}));}) as typeof fetch);
 assert.equal(await api.start(23),'a'.repeat(64));assert.equal(calls[0].url,'https://backend.example/api/v1/games/robby/tickets/');assert.equal(calls[0].init.credentials,'omit');assert.equal(calls[0].init.referrerPolicy,'no-referrer');assert.deepEqual(JSON.parse(String(calls[0].init.body)),{board:robbyBoard(23)});
 for(const level of [-1,100,.5,NaN])assert.throws(()=>robbyBoard(level));
 assert.equal(ROBBY_RULESET,'workshop-v1');
});
test('list/preview never publish, explicit publication sends only frozen level metrics',async()=>{
 const calls:{url:string;init:RequestInit}[]=[],id='aaaaaaaa-0000-0000-0000-000000000001';
 const api=createRobbyLeaderboardApi('',(async(url,init={})=>{calls.push({url:String(url),init});return new Response(JSON.stringify(String(url).includes('/runs/')?{runId:id}:String(url).includes('/preview/')?{rank:1,entries:[{...entry,isOwn:true}]}:{entries:[entry],ownRun:null}));}) as typeof fetch);
 for(const period of ['today','week','month','all'] as const){await api.list(0,period,id);const q=new URL('https://test'+calls.at(-1)!.url).searchParams;assert.equal(q.get('period'),period);assert.equal(q.get('track'),'level-01');assert.equal(q.get('ownRun'),id);}
 await api.preview(0,'week',result);assert.deepEqual(JSON.parse(String(calls.at(-1)!.init.body)),{board:robbyBoard(0),period:'week',...result});assert.equal(calls.some(c=>c.url.includes('/runs/')),false);
 assert.equal(await api.submit('a'.repeat(64),result),id);assert.deepEqual(JSON.parse(String(calls.at(-1)!.init.body)),{ticket:'a'.repeat(64),result});
});
test('malformed responses and backend failure never require a published score to play',async()=>{
 const mock=(data:unknown)=>createRobbyLeaderboardApi('',(async()=>new Response(JSON.stringify(data))) as typeof fetch);
 assert.equal(await mock({ticket:'invalid'}).start(0),null);assert.equal(await createRobbyLeaderboardApi('',(async()=>{throw Error('offline');}) as typeof fetch).start(0),null);
 for(const bad of [{...entry,rank:0},{...entry,steps:0},{...entry,elapsedMs:NaN},{...entry,points:-1},{...entry,isOwn:'yes'}])await assert.rejects(()=>mock({entries:[bad],ownRun:null}).list(0,'all'));
 await assert.rejects(()=>mock({rank:1,entries:[entry]}).preview(0,'all',result));await assert.rejects(()=>mock({runId:'wrong'}).submit('a'.repeat(64),result));
});
test('only solved levels yield a frozen result; time uses simulation and steps exclude belts/blocked input',()=>{
 const game=newRobby();assert.equal(robbyFinalResult(game,80),null);game.phase='lost';assert.equal(robbyFinalResult(game,80),null);
 Object.assign(game,{phase:'won',hearts:8,total:8,score:800,tick:100});const snapshot=robbyFinalResult(game,80);assert.deepEqual(snapshot,result);game.score=999;assert.equal(snapshot!.points,800);
 assert.equal(robbyOwnStep(2,{moves:3,events:[]},true),1);assert.equal(robbyOwnStep(2,{moves:3,events:[{kind:'convey'}]},true),0);assert.equal(robbyOwnStep(2,{moves:3,events:[]},false),0);assert.equal(robbyOwnStep(2,{moves:2,events:[]},true),0);
});
test('backend score caps match all current level bonuses; rule changes must version the board',()=>{
 const caps:number[]=[];
 for(let i=0;i<ROBBY_LEVEL_COUNT;i++){
  const game=newRobby(robbyLevelRows(i)),flowers=game.flowers??[],groups=new Set(flowers.map(f=>f.group).filter(g=>g!==undefined));
  caps.push(game.total*100+flowers.reduce((n,f)=>n+(f.kind==='gold'?300:f.kind==='mushroom'?150:100),0)+groups.size*200);
 }
 assert.deepEqual(caps,[1100,...Array(18).fill(800),1400,1250,1200,1800,1850,1000,800,1100,1100,1000,1300,800,1000,1100,1600,1000,1100,1000,1800,1250,1350,1000,1000,1100,1100,1200,1300,1250,1550,1300,1750,1000,1100,1000,1100,1200,1100,1250,1100,1300,1750,1000,1100,1000,1100,1200,1000,1250,2100,1050,1750,1000,1100,1000,1000,1450,1050,1250,1850,1150,1750,1050,1250,1000,1300,1200,1100,1200,2600,1350,1750,1050,1250,1050,1200,2600,1250,1350,1150,1750,1850]);
 const backend=readFileSync(new URL('../../backend/src/robby-validation.ts',import.meta.url),'utf8');assert.ok(backend.includes("ROBBY_RULESET='"+ROBBY_RULESET+"'"));assert.ok(backend.includes('1100,...Array<number>(18).fill(800),1400,1250,1200,1800,1850,1000,800,1100,1100,1000,1300,800,1000,1100,1600,1000,1100,1000,1800,1250,1350,1000,1000,1100,1100,1200,1300,1250,1550,1300,1750,1000,1100,1000,1100,1200,1100,1250,1100,1300,1750,1000,1100,1000,1100,1200,1000,1250,2100,1050,1750,1000,1100,1000,1000,1450,1050,1250,1850,1150,1750,1050,1250,1000,1300,1200,1100,1200,2600,1350,1750,1050,1250,1050,1200,2600,1250,1350,1150,1750,1850'));
 assert.equal(ROBBY_TICK,.18);
 for(const lang of ['de','en','es','fr'] as const){const copy=robbyBoardCopy(lang);assert.ok(copy.help&&copy.time&&copy.steps&&copy.publish);assert.equal(copy.leaderboardPeriods.length,4);}
});

test('one bounded overview fetch validates all 100 level podiums and rejects malformed or cross-ranked responses',async()=>{
 let url='';const levels=Array.from({length:100},(_,level)=>({level,entries:level===0?[entry]:[]}));
 const api=createRobbyLeaderboardApi('',(async u=>{url=String(u);return new Response(JSON.stringify({levels}));}) as typeof fetch);
 assert.deepEqual(await api.overview('month'),levels);assert.ok(url.includes('/overview/?'));assert.ok(url.includes('period=month'));assert.ok(!url.includes('track='));
 for(const invalid of [levels.slice(1),[...levels.slice(0,99),{level:0,entries:[]}],[{level:0,entries:[{...entry,rank:2}]},...levels.slice(1)],[{level:0,entries:[{...entry,isOwn:true}]},...levels.slice(1)]]){
  const bad=createRobbyLeaderboardApi('',(async()=>new Response(JSON.stringify({levels:invalid}))) as typeof fetch);await assert.rejects(()=>bad.overview('all'));
 }
});

test('the last client board uses the three-digit level-100 track, never a zero-padded alias',()=>{
 assert.equal(robbyBoard(98).track,'level-99');assert.equal(robbyBoard(99).track,'level-100');assert.throws(()=>robbyBoard(100));
});
