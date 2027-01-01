import {recentGameRuns} from './game-recent.js';
import {Router} from 'express';
import {randomUUID} from 'node:crypto';
import type {Config} from './config.js';
import type {Database} from './database.js';
import {token,digest} from './security.js';
import {ApiError,object} from './http.js';
import {board,racerResult,racerSeed,RACER_PERIODS,RACER_TIMEZONE,type RacerPeriod} from './racer-validation.js';
type Ticket={seed:string;game:string;mode:string;track:string;ruleset:string;started_at:Date;submitted_run_id:string|null};
export function racerRouter(config:Config,db:Database){
 const router=Router(),hash=(raw:string)=>digest(config.secret,'racer:'+raw);
 async function limit(ip:string,action:string,max:number){
  const result=await db.query(`INSERT INTO jt_rate_limits(key_hash,hits,expires_at) VALUES($1,1,now()+interval '15 minutes')
   ON CONFLICT(key_hash) DO UPDATE SET hits=CASE WHEN jt_rate_limits.expires_at<=now() THEN 1 ELSE jt_rate_limits.hits+1 END,
   expires_at=CASE WHEN jt_rate_limits.expires_at<=now() THEN now()+interval '15 minutes' ELSE jt_rate_limits.expires_at END RETURNING hits`,[hash('rate:'+action+':'+ip)]);
  if(result.rows[0].hits>max)throw new ApiError(429,'racer_limited');
 }
 router.use(async(req,_res,next)=>{
  if(!config.games.enabled)throw new ApiError(503,'racer_disabled');
  await db.query('DELETE FROM jt_rate_limits WHERE expires_at<=now()');
  await limit(req.ip||'','requests',600);next();
 });
 router.post('/tickets',async(req,res)=>{
  const b=object(req.body,['board','seed']),selected=board(b.board),seed=racerSeed(b.seed);
  await limit(req.ip||'','start',120);
  await db.query('DELETE FROM jt_racer_tickets WHERE expires_at<=now()');
  const raw=token();
  await db.query('INSERT INTO jt_racer_tickets(token_hash,seed,game,mode,track,ruleset) VALUES($1,$2,$3,$4,$5,$6)',
   [hash('ticket:'+raw),seed,selected.game,selected.mode,selected.track,selected.ruleset]);
  res.status(201).json({ticket:raw,expiresIn:86400});
 });
 router.post('/runs',async(req,res)=>{
  const b=object(req.body,['ticket','result']);
  if(typeof b.ticket!=='string'||!/^([a-f0-9]{64})$/.test(b.ticket))throw new ApiError(400,'racer_ticket_invalid');
  await limit(req.ip||'','submit',120);
  const runId=await db.transaction(async client=>{
   const row=(await client.query<Ticket>('SELECT * FROM jt_racer_tickets WHERE token_hash=$1 AND expires_at>now() FOR UPDATE',[hash('ticket:'+b.ticket)])).rows[0];
   if(!row)throw new ApiError(409,'racer_ticket_expired');
   const selected=board({game:row.game,mode:row.mode,track:row.track,ruleset:row.ruleset});
   const result=racerResult(b.result,selected);
   if(row.submitted_run_id)return row.submitted_run_id; // Safe retry after a lost response, never a duplicate run.
   if(result.elapsedMs>Date.now()-row.started_at.getTime()+3000)throw new ApiError(400,'racer_result_too_fast');
   const id=randomUUID();
   await client.query(`INSERT INTO jt_racer_runs(id,game,mode,track,ruleset,seed,points,distance_mm,checkpoints,elapsed_ms)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[id,row.game,row.mode,row.track,row.ruleset,row.seed,result.points,result.distanceMm,result.checkpoints,result.elapsedMs]);
   await client.query('UPDATE jt_racer_tickets SET submitted_run_id=$2 WHERE token_hash=$1',[hash('ticket:'+b.ticket),id]);
   return id;
  });
  res.status(201).json({runId});
 });
 // Read-only hypothetical placement. Only points/distance are sent; no run/ticket is saved.
 router.post('/preview',async(req,res)=>{
  const b=object(req.body,['board','period','points','distanceMm']),selected=board(b.board);
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'racer_period_invalid');
  if(typeof b.points!=='number'||!Number.isSafeInteger(b.points)||b.points<0||b.points>1000000000||
   typeof b.distanceMm!=='number'||!Number.isSafeInteger(b.distanceMm)||b.distanceMm<0||b.distanceMm>15000000000)throw new ApiError(400,'racer_result_invalid');
  await limit(req.ip||'','preview',120);
  const period=b.period as RacerPeriod,unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH candidates AS (
   SELECT id,points,distance_mm,completed_at,false AS is_own FROM jt_racer_runs
    WHERE game=$1 AND mode=$2 AND track=$3 AND ruleset=$4 AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($7,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
   UNION ALL SELECT NULL::uuid,$5::integer,$6::bigint,now(),true
  ), ranked AS (
   SELECT *,row_number() OVER(ORDER BY points DESC,distance_mm DESC,completed_at,is_own,id) AS rank FROM candidates
  ), own AS (SELECT rank FROM ranked WHERE is_own)
  SELECT rank,points,distance_mm,is_own FROM ranked WHERE rank BETWEEN (SELECT rank-2 FROM own) AND (SELECT rank+2 FROM own) ORDER BY rank`,
   [selected.game,selected.mode,selected.track,selected.ruleset,b.points,b.distanceMm,...(period==='all'?[]:[unit])]);
  res.json({period,timezone:RACER_TIMEZONE,rank:Number(rows.rows.find(r=>r.is_own)!.rank),
   entries:rows.rows.map(r=>({rank:Number(r.rank),points:r.points,distanceMm:Number(r.distance_mm),isOwn:r.is_own}))});
 });
 router.get('/recent',async(req,res)=>{object(req.query,[]);res.json(await recentGameRuns(db,'racer'));});
 router.get('/leaderboard',async(req,res)=>{
  const b=object(req.query,['game','mode','track','ruleset','period','ownRun']);
  const selected=board(Object.fromEntries(['game','mode','track','ruleset'].map(k=>[k,b[k]])));
  if(!RACER_PERIODS.includes(b.period as RacerPeriod))throw new ApiError(400,'racer_period_invalid');
  if(b.ownRun!==undefined&&(typeof b.ownRun!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.ownRun)))throw new ApiError(400,'invalid_input');
  const period=b.period as RacerPeriod;
  // Calendar periods, Monday-starting weeks and DST all follow Europe/Berlin, never the DB host zone.
  const unit=period==='today'?'day':period==='week'?'week':'month';
  const rows=await db.query(`WITH ranked AS (
   SELECT id,points,distance_mm,checkpoints,elapsed_ms,completed_at,
    row_number() OVER (ORDER BY points DESC,distance_mm DESC,completed_at,id) AS rank
   FROM jt_racer_runs WHERE game=$1 AND mode=$2 AND track=$3 AND ruleset=$4
    AND completed_at<=now()
    ${period==='all'?'':"AND completed_at>=(date_trunc($5,now() AT TIME ZONE 'Europe/Berlin') AT TIME ZONE 'Europe/Berlin')"}
  ) SELECT * FROM ranked WHERE rank<=100 OR id=$${period==='all'?5:6} ORDER BY rank`,
   [selected.game,selected.mode,selected.track,selected.ruleset,...(period==='all'?[]:[unit]),b.ownRun??null]);
  const publicRun=(r:typeof rows.rows[number])=>({rank:Number(r.rank),points:r.points,distanceMm:Number(r.distance_mm),checkpoints:r.checkpoints,elapsedMs:r.elapsed_ms,isOwn:r.id===b.ownRun});
  res.json({board:selected,period,timezone:RACER_TIMEZONE,entries:rows.rows.filter(r=>Number(r.rank)<=100).map(publicRun),
   ownRun:rows.rows.find(r=>r.id===b.ownRun)?publicRun(rows.rows.find(r=>r.id===b.ownRun)!):null});
 });
 return router;
}
