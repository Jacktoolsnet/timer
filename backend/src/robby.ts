import {recentGameRuns} from './game-recent.js';
import {Router} from 'express';
import {randomUUID} from 'node:crypto';
import type {Config} from './config.js';
import type {Database} from './database.js';
import {token,digest} from './security.js';
import {ApiError,object} from './http.js';
import {RACER_PERIODS,RACER_TIMEZONE,type RacerPeriod} from './racer-validation.js';
import {robbyBoard as board,robbyResult,ROBBY_LEVEL_COUNT} from './robby-validation.js';
type Ticket={game:string;mode:string;track:string;ruleset:string;started_at:Date;submitted_run_id:string|null};
export function robbyRouter(config:Config,db:Database){
 const router=Router(),hash=(raw:string)=>digest(config.secret,'robby:'+raw);
 async function limit(ip:string,action:string,max:number){
  const result=await db.query(`INSERT INTO jt_rate_limits(key_hash,hits,expires_at) VALUES($1,1,now()+interval '15 minutes')
   ON CONFLICT(key_hash) DO UPDATE SET hits=CASE WHEN jt_rate_limits.expires_at<=now() THEN 1 ELSE jt_rate_limits.hits+1 END,
   expires_at=CASE WHEN jt_rate_limits.expires_at<=now() THEN now()+interval '15 minutes' ELSE jt_rate_limits.expires_at END RETURNING hits`,[hash('rate:'+action+':'+ip)]);
  if(result.rows[0].hits>max)throw new ApiError(429,'robby_limited');
 }
 router.use(async(req,_res,next)=>{
  if(!config.games.enabled)throw new ApiError(503,'robby_disabled');
  await db.query('DELETE FROM jt_rate_limits WHERE expires_at<=now()');
  await limit(req.ip||'','requests',600);next();
 });
 router.post('/tickets',async(req,res)=>{
  const b=object(req.body,['board']),selected=board(b.board);
  await limit(req.ip||'','start',120);
  await db.query('DELETE FROM jt_robby_tickets WHERE expires_at<=now()');
  const raw=token();
  await db.query('INSERT INTO jt_robby_tickets(token_hash,game,mode,track,ruleset) VALUES($1,$2,$3,$4,$5)',
   [hash('ticket:'+raw),selected.game,selected.mode,selected.track,selected.ruleset]);
  res.status(201).json({ticket:raw,expiresIn:86400});
 });
 router.post('/runs',async(req,res)=>{
  const b=object(req.body,['ticket','result']);
  if(typeof b.ticket!=='string'||!/^([a-f0-9]{64})$/.test(b.ticket))throw new ApiError(400,'robby_ticket_invalid');
  await limit(req.ip||'','submit',120);
  const runId=await db.transaction(async client=>{
   const row=(await client.query<Ticket>('SELECT * FROM jt_robby_tickets WHERE token_hash=$1 AND expires_at>now() FOR UPDATE',[hash('ticket:'+b.ticket)])).rows[0];
   if(!row)throw new ApiError(409,'robby_ticket_expired');
   board({game:row.game,mode:row.mode,track:row.track,ruleset:row.ruleset});
   const result=robbyResult(b.result,row.track);
   if(row.submitted_run_id)return row.submitted_run_id; // Safe retry after a lost response, never a duplicate run.
   if(result.elapsedMs>Date.now()-row.started_at.getTime()+3000)throw new ApiError(400,'robby_result_too_fast');
   const id=randomUUID();
   await client.query(`INSERT INTO jt_robby_runs(id,game,mode,track,ruleset,points,steps,elapsed_ms)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[id,row.game,row.mode,row.track,row.ruleset,result.points,result.steps,result.elapsedMs]);
   await client.query('UPDATE jt_robby_tickets SET submitted_run_id=$2 WHERE token_hash=$1',[hash('ticket:'+b.ticket),id]);
   return id;
  });
  res.status(201).json({runId});
 });
 // Read-only hypothetical placement. No run or ticket is saved by preview.
 router.post('/preview',async(req,res)=>{
  const b=object(req.body,['board','period','points','steps','elapsedMs']),selected=board(b.board);
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'robby_period_invalid');
  const result=robbyResult({points:b.points,steps:b.steps,elapsedMs:b.elapsedMs},selected.track);
  await limit(req.ip||'','preview',120);
  const period=b.period as RacerPeriod,unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH candidates AS (
   SELECT id,points,steps,elapsed_ms,completed_at,false AS is_own FROM jt_robby_runs
    WHERE game=$1 AND mode=$2 AND track=$3 AND ruleset=$4 AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($8,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
   UNION ALL SELECT NULL::uuid,$5::integer,$6::integer,$7::integer,now(),true
  ), ranked AS (
   SELECT *,row_number() OVER(ORDER BY points DESC,steps,elapsed_ms,completed_at,is_own,id) AS rank FROM candidates
  ), own AS (SELECT rank FROM ranked WHERE is_own)
  SELECT rank,points,steps,elapsed_ms,is_own FROM ranked WHERE rank BETWEEN (SELECT rank-2 FROM own) AND (SELECT rank+2 FROM own) ORDER BY rank`,
   [selected.game,selected.mode,selected.track,selected.ruleset,result.points,result.steps,result.elapsedMs,...(period==='all'?[]:[unit])]);
  res.json({period,timezone:RACER_TIMEZONE,rank:Number(rows.rows.find(r=>r.is_own)!.rank),
   entries:rows.rows.map(r=>({rank:Number(r.rank),points:r.points,steps:r.steps,elapsedMs:r.elapsed_ms,isOwn:r.is_own}))});
 });
 // One bounded query for the complete workshop journey, never one request per level.
 router.get('/overview',async(req,res)=>{
  const b=object(req.query,['game','mode','ruleset','period']);
  const selected=board({game:b.game,mode:b.mode,track:'level-01',ruleset:b.ruleset});
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'robby_period_invalid');
  const period=b.period as RacerPeriod,unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH ranked AS (
   SELECT track,points,steps,elapsed_ms,row_number() OVER(PARTITION BY track ORDER BY points DESC,steps,elapsed_ms,completed_at,id) AS rank
   FROM jt_robby_runs WHERE game=$1 AND mode=$2 AND ruleset=$3 AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($4,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
  ) SELECT * FROM ranked WHERE rank<=3 ORDER BY track,rank`,[selected.game,selected.mode,selected.ruleset,...(period==='all'?[]:[unit])]);
  res.json({period,timezone:RACER_TIMEZONE,levels:Array.from({length:ROBBY_LEVEL_COUNT},(_,level)=>({level,entries:rows.rows.filter(r=>r.track==='level-'+String(level+1).padStart(2,'0')).map(r=>({rank:Number(r.rank),points:r.points,steps:r.steps,elapsedMs:r.elapsed_ms,isOwn:false}))}))});
 });
 router.get('/recent',async(req,res)=>{object(req.query,[]);res.json(await recentGameRuns(db,'robby'));});
 router.get('/leaderboard',async(req,res)=>{
  const b=object(req.query,['game','mode','track','ruleset','period','ownRun']);
  const selected=board(Object.fromEntries(['game','mode','track','ruleset'].map(k=>[k,b[k]])));
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'robby_period_invalid');
  if(b.ownRun!==undefined&&(typeof b.ownRun!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.ownRun)))throw new ApiError(400,'invalid_input');
  const period=b.period as RacerPeriod;
  // Calendar periods, Monday-starting weeks and DST all follow Europe/Berlin, never the DB host zone.
  const unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH ranked AS (
   SELECT id,points,steps,elapsed_ms,completed_at,
    row_number() OVER (ORDER BY points DESC,steps,elapsed_ms,completed_at,id) AS rank
   FROM jt_robby_runs WHERE game=$1 AND mode=$2 AND track=$3 AND ruleset=$4
    AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($5,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
  ) SELECT * FROM ranked WHERE rank<=100 OR id=$${period==='all'?5:6} ORDER BY rank`,
   [selected.game,selected.mode,selected.track,selected.ruleset,...(period==='all'?[]:[unit]),b.ownRun??null]);
  const publicRun=(r:typeof rows.rows[number])=>({rank:Number(r.rank),points:r.points,steps:r.steps,elapsedMs:r.elapsed_ms,isOwn:r.id===b.ownRun});
  res.json({board:selected,period,timezone:RACER_TIMEZONE,entries:rows.rows.filter(r=>Number(r.rank)<=100).map(publicRun),
   ownRun:rows.rows.find(r=>r.id===b.ownRun)?publicRun(rows.rows.find(r=>r.id===b.ownRun)!):null});
 });
 return router;
}
