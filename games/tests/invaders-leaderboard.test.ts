import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createInvadersLeaderboardApi,INVADERS_BOARD,invadersFinalResult} from '../src/lib/invaders-leaderboard.ts';
import {newClassic} from '../src/lib/classic-invaders-engine.ts';
const result={points:80,wave:1,kills:4,elapsedMs:50000,shots:20,ufoKills:0,hits:3,reason:'lives' as const};
const entry={rank:1,points:80,wave:1,kills:4,elapsedMs:50000,isOwn:false};
test('Invaders uses separate versioned API without cookies, names or automatic score submission',async()=>{
 const calls:{url:string;init:RequestInit}[]=[];
 const api=createInvadersLeaderboardApi('https://backend.example/',(async(url,init={})=>{calls.push({url:String(url),init});return new Response(JSON.stringify({ticket:'a'.repeat(64)}));}) as typeof fetch);
 assert.equal(await api.start(42),'a'.repeat(64));assert.equal(calls.length,1);
 assert.equal(calls[0].url,'https://backend.example/api/v1/games/invaders/tickets/');assert.equal(calls[0].init.credentials,'omit');assert.equal(calls[0].init.referrerPolicy,'no-referrer');
 assert.deepEqual(JSON.parse(String(calls[0].init.body)),{board:INVADERS_BOARD,seed:42});
});
test('Invaders preview sends only ranking values, not the finished result or ticket',async()=>{
 let body:unknown,url='';const api=createInvadersLeaderboardApi('',(async(u,init)=>{url=String(u);body=JSON.parse(String(init?.body));return new Response(JSON.stringify({rank:1,entries:[{...entry,isOwn:true}]}));}) as typeof fetch);
 assert.equal((await api.preview('week',result)).rank,1);assert.equal(url,'/api/v1/games/invaders/preview/');assert.deepEqual(body,{board:INVADERS_BOARD,period:'week',points:80,wave:1,kills:4});
});
test('Invaders rejects malformed ticket, list, preview and publication responses; offline play remains possible',async()=>{
 const mock=(data:unknown)=>createInvadersLeaderboardApi('',(async()=>new Response(JSON.stringify(data))) as typeof fetch);
 assert.equal(await mock({ticket:'not-valid'}).start(1),null);
 assert.equal(await createInvadersLeaderboardApi('',(async()=>{throw Error('offline');}) as typeof fetch).start(1),null);
 for(const row of [{...entry,rank:0},{...entry,wave:0},{...entry,kills:1.5},{...entry,elapsedMs:-1}])await assert.rejects(()=>mock({entries:[row],ownRun:null}).list('today'));
 await assert.rejects(()=>mock({rank:1,entries:[]}).preview('all',result));
 await assert.rejects(()=>mock({rank:1,entries:[{...entry,isOwn:false}]}).preview('all',result));
 await assert.rejects(()=>mock({runId:'-----'}).submit('a'.repeat(64),result));
});
test('Invaders lists all calendar periods and sends complete stats only on explicit submit',async()=>{
 const calls:{url:string;init:RequestInit}[]=[],id='aaaaaaaa-0000-0000-0000-000000000001';
 const api=createInvadersLeaderboardApi('',(async(url,init={})=>{calls.push({url:String(url),init});return new Response(JSON.stringify(String(url).includes('/runs/')?{runId:id}:{entries:[entry],ownRun:null}));}) as typeof fetch);
 for(const period of ['today','week','month','all'] as const){await api.list(period,id);const q=new URL('https://games.test'+calls.at(-1)!.url).searchParams;assert.equal(q.get('period'),period);assert.equal(q.get('game'),'jackinvaders');assert.equal(q.get('ownRun'),id);}
 assert.equal(calls.filter(c=>c.init.method==='POST').length,0);assert.equal(await api.submit('a'.repeat(64),result),id);assert.deepEqual(JSON.parse(String(calls.at(-1)!.init.body)),{ticket:'a'.repeat(64),result});
});
test('only game-over produces a result; pause and wave-clear never publish a partial mission',()=>{
 const run=newClassic();assert.equal(invadersFinalResult(run),null);run.phase='playing';assert.equal(invadersFinalResult(run),null);run.phase='wave-clear';assert.equal(invadersFinalResult(run),null);
 Object.assign(run,{phase:'gameover',reason:'lives',time:50,score:80,wave:1,kills:4,shots:20,hits:3});assert.deepEqual(invadersFinalResult(run),result);
});
