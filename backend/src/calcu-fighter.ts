import {Router} from 'express';
import {randomUUID} from 'node:crypto';
import type {Config} from './config.js';
import type {Database} from './database.js';
import {token,digest} from './security.js';
import {ApiError,object} from './http.js';
import {FIGHTER_LEVELS,FIGHTER_RULESET,replayFighter,type FighterLevel} from './calcu-fighter-engine.js';
import {RACER_PERIODS,type RacerPeriod} from './racer-validation.js';
export function calcuLevel(value:unknown):FighterLevel{if(!FIGHTER_LEVELS.includes(value as FighterLevel))throw new ApiError(400,'calcu_level_invalid');return value as FighterLevel;}
export function calcuResult(seed:number,level:FighterLevel,value:unknown){try{return replayFighter(seed,level,value);}catch{throw new ApiError(400,'calcu_result_invalid');}}
export function calcuFighterRouter(config:Config,db:Database){
 const router=Router(),hash=(value:string)=>digest(config.secret,'calcu:'+value);
 async function limit(ip:string,action:string,max:number){
  const result=await db.query(`INSERT INTO jt_rate_limits(key_hash,hits,expires_at) VALUES($1,1,now()+interval '15 minutes')
   ON CONFLICT(key_hash) DO UPDATE SET hits=CASE WHEN jt_rate_limits.expires_at<=now() THEN 1 ELSE jt_rate_limits.hits+1 END,
   expires_at=CASE WHEN jt_rate_limits.expires_at<=now() THEN now()+interval '15 minutes' ELSE jt_rate_limits.expires_at END RETURNING hits`,[hash(action+':'+ip)]);
  if(result.rows[0].hits>max)throw new ApiError(429,'calcu_limited');
 }
 router.use(async(req,_res,next)=>{if(!config.games.enabled)throw new ApiError(503,'calcu_disabled');await limit(req.ip||'','requests',600);next();});
 router.post('/tickets',async(req,res)=>{
  const b=object(req.body,['difficulty','seed']),level=calcuLevel(b.difficulty);
  if(!Number.isSafeInteger(b.seed)||Number(b.seed)<0||Number(b.seed)>0xffffffff)throw new ApiError(400,'calcu_seed_invalid');
  await limit(req.ip||'','starts',120);await db.query('DELETE FROM jt_calcu_tickets WHERE expires_at<=now()');await db.query('DELETE FROM jt_rate_limits WHERE expires_at<=now()');
  const raw=token();await db.query('INSERT INTO jt_calcu_tickets(token_hash,seed,difficulty,ruleset) VALUES($1,$2,$3,$4)',[hash('ticket:'+raw),b.seed,level,FIGHTER_RULESET]);
  res.status(201).json({ticket:raw,expiresIn:86400});
 });
 router.post('/runs',async(req,res)=>{
  const b=object(req.body,['ticket','answers']);if(typeof b.ticket!=='string'||! /^[a-f0-9]{64}$/.test(b.ticket))throw new ApiError(400,'calcu_ticket_invalid');
  await limit(req.ip||'','publish',100);
  const runId=await db.transaction(async client=>{
   const row=(await client.query<{seed:string;difficulty:FighterLevel;ruleset:string;started_at:Date;submitted_run_id:string|null}>('SELECT * FROM jt_calcu_tickets WHERE token_hash=$1 AND expires_at>now() FOR UPDATE',[hash('ticket:'+b.ticket)])).rows[0];
   if(!row||row.ruleset!==FIGHTER_RULESET)throw new ApiError(409,'calcu_ticket_expired');
   const result=calcuResult(Number(row.seed),calcuLevel(row.difficulty),b.answers);
   if(row.submitted_run_id)return row.submitted_run_id;
   if(result.responseMs>Date.now()-new Date(row.started_at).getTime()+3000)throw new ApiError(400,'calcu_result_implausible');
   const id=randomUUID();await client.query('INSERT INTO jt_calcu_runs(id,difficulty,ruleset,correct,response_ms) VALUES($1,$2,$3,$4,$5)',[id,row.difficulty,row.ruleset,result.correct,result.responseMs]);
   await client.query('UPDATE jt_calcu_tickets SET submitted_run_id=$2 WHERE token_hash=$1',[hash('ticket:'+b.ticket),id]);return id;
  });res.status(201).json({runId});
 });
 router.post('/preview',async(req,res)=>{
  const b=object(req.body,['difficulty','correct','responseMs']),level=calcuLevel(b.difficulty);
  if(!Number.isSafeInteger(b.correct)||Number(b.correct)<0||Number(b.correct)>10||!Number.isSafeInteger(b.responseMs)||Number(b.responseMs)<10||Number(b.responseMs)>200000)throw new ApiError(400,'calcu_result_invalid');
  await limit(req.ip||'','preview',120);
  const rows=await db.query(`WITH candidates AS (
   SELECT id,correct,response_ms,completed_at,false AS is_own FROM jt_calcu_runs WHERE difficulty=$1 AND ruleset=$2 AND completed_at<=now()
   UNION ALL SELECT NULL::uuid,$3::integer,$4::integer,now(),true
  ), ranked AS (SELECT *,row_number() OVER(ORDER BY correct DESC,response_ms,completed_at,is_own,id) AS rank FROM candidates),
  own AS (SELECT rank FROM ranked WHERE is_own)
  SELECT rank,correct,response_ms,is_own FROM ranked WHERE rank BETWEEN (SELECT rank-2 FROM own) AND (SELECT rank+2 FROM own) ORDER BY rank`,[level,FIGHTER_RULESET,b.correct,b.responseMs]);
  const own=rows.rows.find(r=>r.is_own);res.json({rank:Number(own!.rank),entries:rows.rows.map(r=>({rank:Number(r.rank),correct:r.correct,responseMs:r.response_ms,isOwn:r.is_own}))});
 });
 router.get('/leaderboard',async(req,res)=>{
  const b=object(req.query,['difficulty','period']),level=calcuLevel(b.difficulty);
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'calcu_period_invalid');
  const period=b.period as RacerPeriod,unit=period==='today'?'day':period==='week'?'week':'month';
  const result=await db.query(`SELECT correct,response_ms,row_number() OVER(ORDER BY correct DESC,response_ms,completed_at,id) AS rank FROM jt_calcu_runs
   WHERE difficulty=$1 AND ruleset=$2 AND completed_at<=now()
   ${period==='all'?'':"AND completed_at>=(date_trunc($3,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
   ORDER BY correct DESC,response_ms,completed_at,id LIMIT 100`,[level,FIGHTER_RULESET,...(period==='all'?[]:[unit])]);
  res.json({difficulty:level,period,entries:result.rows.map(r=>({rank:Number(r.rank),correct:r.correct,responseMs:r.response_ms}))});
 });
 router.get('/recent',async(req,res)=>{
  object(req.query,[]);
  const result=await db.query(`WITH recent AS (SELECT * FROM jt_calcu_runs WHERE ruleset=$1 AND completed_at<=now() ORDER BY completed_at DESC,id DESC LIMIT 10)
   SELECT r.*,1+(SELECT count(*) FROM jt_calcu_runs p WHERE p.ruleset=r.ruleset AND p.difficulty=r.difficulty AND p.completed_at<=now()
   AND (p.correct>r.correct OR (p.correct=r.correct AND (p.response_ms,p.completed_at,p.id)<(r.response_ms,r.completed_at,r.id)))) AS rank FROM recent r ORDER BY r.completed_at DESC,r.id DESC`,[FIGHTER_RULESET]);
  res.json({entries:result.rows.map(r=>({rank:Number(r.rank),difficulty:r.difficulty,correct:r.correct,responseMs:r.response_ms,publishedAt:new Date(r.completed_at).toISOString()}))});
 });return router;
}
