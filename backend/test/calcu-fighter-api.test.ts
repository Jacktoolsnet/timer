import {test} from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type {AddressInfo} from 'node:net';
import type {Config} from '../src/config.js';
import type {Database} from '../src/database.js';
import {ApiError} from '../src/http.js';
import {calcuFighterRouter} from '../src/calcu-fighter.js';
import {fighterQuestions} from '../src/calcu-fighter-engine.js';
async function server(enabled=true){
 const calls:{sql:string;params:any[]}[]=[],tickets=new Map<string,any>(),runs:any[]=[];
 const query=async(sql:string,params:any[]=[])=>{
  calls.push({sql,params});
  if(sql.includes('INSERT INTO jt_rate_limits'))return {rows:[{hits:1}]};
  if(sql.includes('INSERT INTO jt_calcu_tickets'))tickets.set(params[0],{seed:String(params[1]),difficulty:params[2],ruleset:params[3],started_at:new Date(Date.now()-60000),submitted_run_id:null});
  if(sql.includes('SELECT * FROM jt_calcu_tickets'))return {rows:tickets.has(params[0])?[tickets.get(params[0])]:[]};
  if(sql.includes('INSERT INTO jt_calcu_runs'))runs.push(params);
  if(sql.includes('UPDATE jt_calcu_tickets'))tickets.get(params[0]).submitted_run_id=params[1];
  if(sql.includes('WITH candidates'))return {rows:[{rank:'1',correct:params[2],response_ms:params[3],is_own:true}]};
  if(sql.includes('WITH recent'))return {rows:[{rank:'1',difficulty:'easy',correct:10,response_ms:12340,completed_at:new Date('2027-01-01T10:00:00Z')}]};
  if(sql.startsWith('SELECT correct,response_ms'))return {rows:[{rank:'1',correct:10,response_ms:12340}]};
  return {rows:[]};
 };
 const db={query,transaction:async(work:any)=>work({query})} as unknown as Database;
 const app=express();app.use(express.json({limit:'16kb'}));app.use('/calcu',calcuFighterRouter({secret:'test-only-not-a-production-secret-123456789',games:{enabled}} as Config,db));
 app.use((err:any,_req:any,res:any,_next:any)=>res.status(err instanceof ApiError?err.status:500).json({error:err instanceof ApiError?err.code:'internal_error'}));
 const http=app.listen(0,'127.0.0.1');await new Promise<void>(r=>http.on('listening',r));const base='http://127.0.0.1:'+(http.address() as AddressInfo).port+'/calcu';
 const call=(path:string,body?:unknown)=>fetch(base+path,{method:body===undefined?'GET':'POST',...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 return {calls,tickets,runs,call,close:()=>new Promise<void>(r=>http.close(()=>r()))};
}
test('duel tickets are hashed, results are recomputed, retries are idempotent and preview never stores a run',async t=>{
 const s=await server();t.after(s.close);const start=await s.call('/tickets',{difficulty:'easy',seed:42});assert.equal(start.status,201);const ticket=(await start.json()).ticket;assert.match(ticket,/^[a-f0-9]{64}$/);assert.notEqual([...s.tickets.keys()][0],ticket);
 const preview=await s.call('/preview',{difficulty:'easy',correct:10,responseMs:12340});assert.equal(preview.status,200);assert.equal((await preview.json()).rank,1);assert.equal(s.runs.length,0);
 const answers=fighterQuestions(42,'easy').map(q=>({choice:q.value,ms:1234}));const result=await s.call('/runs',{ticket,answers});assert.equal(result.status,201);const id=(await result.json()).runId;assert.equal(s.runs.length,1);assert.equal(s.runs[0][3],10);assert.equal(s.runs[0][4],12340);
 const retry=await s.call('/runs',{ticket,answers});assert.equal((await retry.json()).runId,id);assert.equal(s.runs.length,1);
 assert.ok(s.calls.some(c=>c.sql.includes('FOR UPDATE')));assert.ok(s.calls.every(c=>!c.sql.includes(ticket)));
});
test('read-only boards use calendar periods and publish no identity; recent duels include their matching level',async t=>{
 const s=await server();t.after(s.close);
 for(const period of ['today','week','month','all']){const r=await s.call('/leaderboard?difficulty=easy&period='+period);assert.equal(r.status,200);assert.deepEqual((await r.json()).entries,[{rank:1,correct:10,responseMs:12340}]);}
 const sql=s.calls.find(c=>c.sql.startsWith('SELECT correct,response_ms')&&c.params[2]==='week')!.sql;assert.ok(sql.includes("Europe/Berlin"));assert.ok(sql.includes('LIMIT 100'));assert.ok(!sql.includes('OFFSET'));
 const recent=await s.call('/recent');assert.equal(recent.status,200);assert.equal((await recent.json()).entries[0].difficulty,'easy');assert.equal(s.runs.length,0);
});
test('malformed logs, invented boards, identity fields and expired tickets fail closed',async t=>{
 const s=await server();t.after(s.close);
 for(const [path,body] of [['/tickets',{difficulty:'practice',seed:42}],['/tickets',{difficulty:'easy',seed:-1}],['/tickets',{difficulty:'easy',seed:42,name:'child'}],['/preview',{difficulty:'easy',correct:11,responseMs:100}],['/preview',{difficulty:'easy',correct:10,responseMs:100,name:'child'}],['/runs',{ticket:'a'.repeat(64),answers:[]}]] as const){const r=await s.call(path,body);assert.ok(r.status>=400&&r.status<500);}
 assert.equal((await s.call('/leaderboard?difficulty=easy&period=tomorrow')).status,400);assert.equal((await s.call('/leaderboard?difficulty=easy%27%3B&period=all')).status,400);assert.equal((await s.call('/recent?name=child')).status,400);
 const started=await s.call('/tickets',{difficulty:'hard',seed:42}),ticket=(await started.json()).ticket;assert.equal((await s.call('/runs',{ticket,answers:Array(10).fill({choice:9999,ms:1})})).status,400);assert.equal(s.runs.length,0);
});
test('the existing games switch disables CalcuFighter without touching the database',async t=>{
 const s=await server(false);t.after(s.close);assert.equal((await s.call('/leaderboard?difficulty=easy&period=today')).status,503);assert.equal(s.calls.length,0);
});
