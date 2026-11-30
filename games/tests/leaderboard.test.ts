import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLeaderboardApi,RACER_BOARD} from '../src/lib/racer-leaderboard.ts';
test('leaderboard uses dedicated API, no cookies, strict board and an opaque short-lived ticket',async()=>{
 const calls:{url:string;init:RequestInit}[]=[];
 const request=(async(url:string|URL|Request,init:RequestInit={})=>{
  calls.push({url:String(url),init});return new Response(JSON.stringify({ticket:'a'.repeat(64)}),{status:201});
 }) as typeof fetch;
 const api=createLeaderboardApi('https://backend.example/',request);
 assert.equal(await api.start(42),'a'.repeat(64));
 assert.equal(calls[0].url,'https://backend.example/api/v1/games/racer/tickets/');
 assert.equal(calls[0].init.credentials,'omit');assert.equal(calls[0].init.referrerPolicy,'no-referrer');
 assert.deepEqual(JSON.parse(String(calls[0].init.body)),{board:RACER_BOARD,seed:42});
 assert.equal(calls.length,1); // Starting never uploads an outcome.
});
test('offline ticket failure is nonfatal, malformed responses and submission failures are rejected',async()=>{
 const offline=createLeaderboardApi('',(async()=>{throw Error('offline');}) as typeof fetch);
 assert.equal(await offline.start(42),null);
 const invalid=createLeaderboardApi('',(async()=>new Response(JSON.stringify({entries:[{rank:'1'}],ownRun:null}))) as typeof fetch);
 await assert.rejects(()=>invalid.list('today'));
 const rejected=createLeaderboardApi('',(async()=>new Response('{"error":"racer_result_implausible"}',{status:400})) as typeof fetch);
 await assert.rejects(()=>rejected.submit('a'.repeat(64),{} as never),{message:'racer_result_implausible'});
});
test('leaderboard periods and own-run highlight are scoped to the selected board',async()=>{
 let requested='';
 const api=createLeaderboardApi('',(async(url:string|URL|Request)=>{requested=String(url);return new Response('{"entries":[],"ownRun":null}');}) as typeof fetch);
 assert.deepEqual(await api.list('month','aaaaaaaa-0000-0000-0000-000000000001'),{entries:[],ownRun:null});
 const query=new URL('https://games.test'+requested).searchParams;
 assert.equal(new URL('https://games.test'+requested).pathname,'/api/v1/games/racer/leaderboard/');
 assert.equal(query.get('period'),'month');assert.equal(query.get('ownRun'),'aaaaaaaa-0000-0000-0000-000000000001');assert.equal(query.get('ruleset'),'endless-v1');
});
test('rank preview sends only ranking values and never publishes; malformed neighbor lists are rejected',async()=>{
 const calls:{url:string;body:unknown}[]=[];
 const api=createLeaderboardApi('',(async(url,init)=>{
  calls.push({url:String(url),body:JSON.parse(String(init?.body))});
  return new Response(JSON.stringify({rank:3,entries:[{rank:3,points:100,distanceMm:10000,isOwn:true}]}));
 }) as typeof fetch);
 assert.equal((await api.preview('week',{points:100,distanceMm:10000})).rank,3);
 assert.equal(calls.length,1);assert.equal(calls[0].url,'/api/v1/games/racer/preview/');
 assert.deepEqual(calls[0].body,{board:RACER_BOARD,period:'week',points:100,distanceMm:10000});
 const invalid=createLeaderboardApi('',(async()=>new Response('{"rank":3,"entries":[]}')) as typeof fetch);
 await assert.rejects(()=>invalid.preview('today',{points:0,distanceMm:0}));
});

test('circuit API tickets and lists are explicitly separated from the default endless board',async()=>{
 const {CIRCUIT_BOARD}=await import('../src/lib/racer-leaderboard.ts');const calls:{url:string;body:any}[]=[];
 const api=createLeaderboardApi('',(async(url,init)=>{calls.push({url:String(url),body:init?.body?JSON.parse(String(init.body)):null});return new Response(JSON.stringify(init?.body?{ticket:'b'.repeat(64)}:{entries:[],ownRun:null}));}) as typeof fetch,CIRCUIT_BOARD);
 assert.equal(await api.start(0),'b'.repeat(64));assert.deepEqual(calls[0].body.board,CIRCUIT_BOARD);
 await api.list('week');const query=new URL('https://test.invalid'+calls[1].url).searchParams;assert.equal(query.get('mode'),'circuit');assert.equal(query.get('track'),'neon-ring');assert.equal(query.get('ruleset'),'neon-ring-v1');
});
