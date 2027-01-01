import {recentGameRuns} from './game-recent.js';
import {currentDokuDaily,readDokuDaily} from './doku-daily.js';
import {Router} from 'express';
import {randomUUID} from 'node:crypto';
import type {Config} from './config.js';
import type {Database} from './database.js';
import {token,digest} from './security.js';
import {ApiError,object} from './http.js';
import {RACER_PERIODS,RACER_TIMEZONE,type RacerPeriod} from './racer-validation.js';
import {dokuBoard as board,dokuResult,dokuMetrics,dokuTier,dokuInteger} from './doku-validation.js';
type Ticket={game:string;mode:string;track:string;ruleset:string;seed:string;day:string|null;started_at:Date;submitted_run_id:string|null};
export function dokuRouter(config:Config,db:Database){
 const router=Router(),hash=(raw:string)=>digest(config.secret,'doku:'+raw);
 async function limit(ip:string,action:string,max:number){
  const result=await db.query(`INSERT INTO jt_rate_limits(key_hash,hits,expires_at) VALUES($1,1,now()+interval '15 minutes')
   ON CONFLICT(key_hash) DO UPDATE SET hits=CASE WHEN jt_rate_limits.expires_at<=now() THEN 1 ELSE jt_rate_limits.hits+1 END,
   expires_at=CASE WHEN jt_rate_limits.expires_at<=now() THEN now()+interval '15 minutes' ELSE jt_rate_limits.expires_at END RETURNING hits`,[hash('rate:'+action+':'+ip)]);
  if(result.rows[0].hits>max)throw new ApiError(429,'doku_limited');
 }
 router.use(async(req,_res,next)=>{
  if(!config.games.enabled)throw new ApiError(503,'doku_disabled');
  await db.query('DELETE FROM jt_rate_limits WHERE expires_at<=now()');
  await limit(req.ip||'','requests',600);next();
 });
 async function verifyDaily(selected:ReturnType<typeof board>,seed?:number){
  if(selected.mode!=='daily')return;
  const task=await readDokuDaily(db,selected.day!);
  if(task.difficulty!==selected.track||(seed!==undefined&&task.seed!==seed))throw new ApiError(400,'doku_daily_mismatch');
 }
 router.get('/daily',async(req,res)=>{object(req.query,[]);res.json(await currentDokuDaily(db));});
 router.post('/tickets',async(req,res)=>{
  const b=object(req.body,['board','seed']),selected=board(b.board),seed=dokuInteger(b.seed,0,0xffffffff);
  await verifyDaily(selected,seed);
  await limit(req.ip||'','start',120);
  await db.query('DELETE FROM jt_doku_tickets WHERE expires_at<=now()');
  const raw=token();
  await db.query('INSERT INTO jt_doku_tickets(token_hash,game,mode,track,ruleset,seed,challenge_day) VALUES($1,$2,$3,$4,$5,$6,$7)',
   [hash('ticket:'+raw),selected.game,selected.mode,selected.track,selected.ruleset,seed,selected.day??null]);
  res.status(201).json({ticket:raw,expiresIn:604800});
 });
 router.post('/runs',async(req,res)=>{
  const b=object(req.body,['ticket','result']);
  if(typeof b.ticket!=='string'||!/^([a-f0-9]{64})$/.test(b.ticket))throw new ApiError(400,'doku_ticket_invalid');
  await limit(req.ip||'','submit',120);
  const runId=await db.transaction(async client=>{
   const row=(await client.query<Ticket>("SELECT *,to_char(challenge_day,'YYYY-MM-DD') AS day FROM jt_doku_tickets WHERE token_hash=$1 AND expires_at>now() FOR UPDATE",[hash('ticket:'+b.ticket)])).rows[0];
   if(!row)throw new ApiError(409,'doku_ticket_expired');
   const selected=board({game:row.game,mode:row.mode,track:row.track,ruleset:row.ruleset,...(row.mode==='daily'?{day:row.day}:{})});
   const result=dokuResult(b.result,selected.track,Number(row.seed));
   if(row.submitted_run_id)return row.submitted_run_id; // Safe retry after a lost response, never a duplicate run.
   if(result.elapsedMs>Date.now()-row.started_at.getTime()+3000)throw new ApiError(400,'doku_result_too_fast');
   const id=randomUUID();
   await client.query(`INSERT INTO jt_doku_runs(id,game,mode,track,ruleset,elapsed_ms,checks,hints,challenge_day)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)`,[id,row.game,row.mode,row.track,row.ruleset,result.elapsedMs,result.checks,result.hints,selected.day??null]);
   await client.query('UPDATE jt_doku_tickets SET submitted_run_id=$2 WHERE token_hash=$1',[hash('ticket:'+b.ticket),id]);
   return id;
  });
  res.status(201).json({runId});
 });
 // Hypothetical placement never persists a result or ticket.
 router.post('/preview',async(req,res)=>{
  const b=object(req.body,['board','period','elapsedMs','checks','hints']),selected=board(b.board);
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'doku_period_invalid');
  if(selected.mode==='daily'&&b.period!=='all')throw new ApiError(400,'doku_period_invalid');
  await verifyDaily(selected);
  const result=dokuMetrics({elapsedMs:b.elapsedMs,checks:b.checks,hints:b.hints});
  await limit(req.ip||'','preview',120);
  const period=b.period as RacerPeriod,unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH candidates AS (
   SELECT id,elapsed_ms,checks,hints,tier,completed_at,false AS is_own FROM jt_doku_runs
    WHERE game=$1 AND mode=$2 AND track=$3 AND ruleset=$4 AND challenge_day IS NOT DISTINCT FROM $5::date AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($10,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
   UNION ALL SELECT NULL::uuid,$6::integer,$7::integer,$8::integer,$9::integer,now(),true
  ), ranked AS (
   SELECT *,row_number() OVER(ORDER BY tier,elapsed_ms,hints,checks,completed_at,is_own,id) AS rank FROM candidates
  ), own AS (SELECT rank FROM ranked WHERE is_own)
  SELECT rank,elapsed_ms,checks,hints,tier,is_own FROM ranked WHERE rank BETWEEN (SELECT rank-2 FROM own) AND (SELECT rank+2 FROM own) ORDER BY rank`,
   [selected.game,selected.mode,selected.track,selected.ruleset,selected.day??null,result.elapsedMs,result.checks,result.hints,dokuTier(result),...(period==='all'?[]:[unit])]);
  res.json({period,timezone:RACER_TIMEZONE,rank:Number(rows.rows.find(r=>r.is_own)!.rank),
   entries:rows.rows.map(r=>({rank:Number(r.rank),elapsedMs:r.elapsed_ms,checks:r.checks,hints:r.hints,tier:r.tier,isOwn:r.is_own}))});
 });
 router.get('/recent',async(req,res)=>{object(req.query,[]);res.json(await recentGameRuns(db,'doku'));});
 router.get('/leaderboard',async(req,res)=>{
  const b=object(req.query,['game','mode','track','ruleset','day','period','ownRun']);
  const selected=board(Object.fromEntries(['game','mode','track','ruleset','day'].filter(k=>b[k]!==undefined).map(k=>[k,b[k]])));
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'doku_period_invalid');
  if(selected.mode==='daily'&&b.period!=='all')throw new ApiError(400,'doku_period_invalid');
  await verifyDaily(selected);
  if(b.ownRun!==undefined&&(typeof b.ownRun!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.ownRun)))throw new ApiError(400,'invalid_input');
  const period=b.period as RacerPeriod,unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH ranked AS (
   SELECT id,elapsed_ms,checks,hints,tier,completed_at,
    row_number() OVER (ORDER BY tier,elapsed_ms,hints,checks,completed_at,id) AS rank
   FROM jt_doku_runs WHERE game=$1 AND mode=$2 AND track=$3 AND ruleset=$4 AND challenge_day IS NOT DISTINCT FROM $5::date
    AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($6,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
  ) SELECT * FROM ranked WHERE rank<=100 OR id=$${period==='all'?6:7} ORDER BY rank`,
   [selected.game,selected.mode,selected.track,selected.ruleset,selected.day??null,...(period==='all'?[]:[unit]),b.ownRun??null]);
  const publicRun=(r:typeof rows.rows[number])=>({rank:Number(r.rank),elapsedMs:r.elapsed_ms,checks:r.checks,hints:r.hints,tier:r.tier,isOwn:r.id===b.ownRun});
  res.json({board:selected,period,timezone:RACER_TIMEZONE,entries:rows.rows.filter(r=>Number(r.rank)<=100).map(publicRun),
   ownRun:rows.rows.find(r=>r.id===b.ownRun)?publicRun(rows.rows.find(r=>r.id===b.ownRun)!):null});
 });
 return router;
}
