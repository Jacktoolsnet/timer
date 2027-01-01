import type {Database} from './database.js';
import {RACER_BOARD,CIRCUIT_BOARD,SPEEDWAY_BOARD} from './racer-validation.js';
import {INVADERS_BOARD} from './invaders-validation.js';
import {ROBBY_RULESET,ROBBY_LEVEL_COUNT} from './robby-validation.js';
import {DOKU_RULESET} from './doku-validation.js';
export type RecentGame='racer'|'invaders'|'robby'|'doku';

/** Fixed policies, never SQL identifiers or ordering supplied by a request.
 * Rank only ten recent rows, against the matching all-time board and tie-breaks. */
export async function recentGameRuns(db:Pick<Database,'query'>,game:RecentGame){
 const policies={
  racer:{table:'jt_racer_runs',params:[RACER_BOARD.game,...[RACER_BOARD,CIRCUIT_BOARD,SPEEDWAY_BOARD].flatMap(b=>[b.mode,b.track,b.ruleset])],
   filter:[0,1,2].map((_,i)=>`(mode=$${2+i*3} AND track=$${3+i*3} AND ruleset=$${4+i*3})`).join(' OR '),
   better:'(p.points,p.distance_mm)>(r.points,r.distance_mm) OR ((p.points,p.distance_mm)=(r.points,r.distance_mm) AND (p.completed_at,p.id)<(r.completed_at,r.id))'},
  invaders:{table:'jt_invaders_runs',params:[INVADERS_BOARD.game,INVADERS_BOARD.mode,INVADERS_BOARD.track,INVADERS_BOARD.ruleset],filter:'mode=$2 AND track=$3 AND ruleset=$4',
   better:'(p.points,p.wave,p.kills)>(r.points,r.wave,r.kills) OR ((p.points,p.wave,p.kills)=(r.points,r.wave,r.kills) AND (p.completed_at,p.id)<(r.completed_at,r.id))'},
  robby:{table:'jt_robby_runs',params:['robby-quest',ROBBY_RULESET,Array.from({length:ROBBY_LEVEL_COUNT},(_,i)=>'level-'+String(i+1).padStart(2,'0'))],filter:"mode='level' AND ruleset=$2 AND track=ANY($3::text[])",
   better:'p.points>r.points OR (p.points=r.points AND (p.steps,p.elapsed_ms,p.completed_at,p.id)<(r.steps,r.elapsed_ms,r.completed_at,r.id))'},
  doku:{table:'jt_doku_runs',params:['jackdoku',DOKU_RULESET],filter:"ruleset=$2 AND mode IN ('random','daily') AND track IN ('easy','medium','hard')",
   better:'(p.tier,p.elapsed_ms,p.hints,p.checks,p.completed_at,p.id)<(r.tier,r.elapsed_ms,r.hints,r.checks,r.completed_at,r.id)'},
 };
 const policy=policies[game];
 const result=await db.query(`WITH recent AS (
  SELECT * FROM ${policy.table} WHERE game=$1 AND (${policy.filter}) AND completed_at<=now()
  ORDER BY completed_at DESC,id DESC LIMIT 10
 ) SELECT r.*,${game==='doku'?"to_char(r.challenge_day,'YYYY-MM-DD') AS day,":''}
  1+(SELECT count(*) FROM ${policy.table} p
   WHERE p.game=r.game AND p.mode=r.mode AND p.track=r.track AND p.ruleset=r.ruleset
    ${game==='doku'?'AND p.challenge_day IS NOT DISTINCT FROM r.challenge_day':''}
    AND p.completed_at<=now() AND (${policy.better})) AS rank
 FROM recent r ORDER BY r.completed_at DESC,r.id DESC`,policy.params);
 return {entries:result.rows.map(r=>({
  board:{game:r.game,mode:r.mode,track:r.track,ruleset:r.ruleset,...(r.day?{day:r.day}:{})},
  rank:Number(r.rank),publishedAt:new Date(r.completed_at).toISOString(),elapsedMs:r.elapsed_ms,
  ...(game==='doku'?{checks:r.checks,hints:r.hints}:game==='robby'?{points:r.points,steps:r.steps}:game==='invaders'?{points:r.points,wave:r.wave,kills:r.kills}:{points:r.points,distanceMm:Number(r.distance_mm),checkpoints:r.checkpoints}),
 }))};
}
