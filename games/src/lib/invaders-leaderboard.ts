import {LeaderboardError,type LeaderboardPeriod} from './racer-leaderboard.ts';
import type {ClassicRun} from './classic-invaders-engine.ts';
export {LEADERBOARD_PERIODS,LeaderboardError,type LeaderboardPeriod} from './racer-leaderboard.ts';
export const INVADERS_BOARD={game:'jackinvaders',mode:'classic',track:'formation',ruleset:'classic3d-v3'} as const;
export type InvadersResult={points:number;wave:number;kills:number;elapsedMs:number;shots:number;ufoKills:number;hits:number;reason:'lives'|'invasion'};
export type InvadersRank=Pick<InvadersResult,'points'|'wave'|'kills'>&{rank:number;isOwn:boolean};
export type InvadersEntry=InvadersRank&{elapsedMs:number};
export function invadersFinalResult(run:ClassicRun):InvadersResult|null{
 if(run.phase!=='gameover'||!run.reason)return null;
 return {points:run.score,wave:run.wave,kills:run.kills,elapsedMs:Math.max(1,Math.round(run.time*1000)),shots:run.shots,ufoKills:run.ufoKills,hits:run.hits,reason:run.reason};
}
const integer=(n:unknown,min:number,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const rank=(r:InvadersRank)=>r&&integer(r.rank,1)&&integer(r.points,0,1e9)&&integer(r.wave,1,4000)&&integer(r.kills,0,128000)&&typeof r.isOwn==='boolean';
export function createInvadersLeaderboardApi(base:string,request:typeof fetch=fetch){
 const path=base.replace(/\/$/,'')+'/api/v1/games/invaders';
 async function call(route:string,body?:unknown){
  const response=await request(path+route,{method:body===undefined?'GET':'POST',credentials:'omit',referrerPolicy:'no-referrer',...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(8000)});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw new LeaderboardError(typeof data.error==='string'?data.error:'unavailable');}return response.json();
 }
 return {
  async start(seed:number):Promise<string|null>{try{const data=await call('/tickets/',{board:INVADERS_BOARD,seed});return typeof data.ticket==='string'&&/^[a-f0-9]{64}$/.test(data.ticket)?data.ticket:null;}catch{return null;}},
  async list(period:LeaderboardPeriod,ownRun?:string):Promise<{entries:InvadersEntry[];ownRun:InvadersEntry|null}>{
   const data=await call('/leaderboard/?'+new URLSearchParams({...INVADERS_BOARD,period,...(ownRun?{ownRun}:{})}));
   const valid=(r:InvadersEntry)=>rank(r)&&integer(r.elapsedMs,1,21600000);
   if(!Array.isArray(data.entries)||data.entries.length>100||!data.entries.every(valid)||(data.ownRun!==null&&!valid(data.ownRun)))throw new LeaderboardError('invalid_response');return data;
  },
  async preview(period:LeaderboardPeriod,result:Pick<InvadersResult,'points'|'wave'|'kills'>):Promise<{rank:number;entries:InvadersRank[]}>{
   const data=await call('/preview/',{board:INVADERS_BOARD,period,points:result.points,wave:result.wave,kills:result.kills});
   if(!integer(data.rank,1)||!Array.isArray(data.entries)||data.entries.length>5||!data.entries.every(rank)||data.entries.filter((r:InvadersRank)=>r.isOwn).length!==1||!data.entries.some((r:InvadersRank)=>r.isOwn&&r.rank===data.rank))throw new LeaderboardError('invalid_response');return data;
  },
  async submit(ticket:string,result:InvadersResult):Promise<string>{const data=await call('/runs/',{ticket,result});if(typeof data.runId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.runId))throw new LeaderboardError('invalid_response');return data.runId;},
 };
}
