import {validDailyTask,type DokuDailyTask} from './doku-daily.ts';
import {LeaderboardError,type LeaderboardPeriod} from './racer-leaderboard.ts';
import {finished,type Difficulty,type Run} from './jackdoku-engine.ts';
export {LEADERBOARD_PERIODS,LeaderboardError,type LeaderboardPeriod} from './racer-leaderboard.ts';
export const DOKU_RULESET='sudoku-v1';
export const DOKU_DIFFICULTIES=['easy','medium','hard'] as const;
export const dokuBoard=(difficulty:Difficulty,day?:string):Record<string,string>=>({game:'jackdoku',mode:day?'daily':'random',track:difficulty,ruleset:DOKU_RULESET,...(day?{day}:{})});
export type DokuMetrics={elapsedMs:number;checks:number;hints:number};
export type DokuResult=DokuMetrics&{solution:string};
export type DokuEntry=DokuMetrics&{tier:number;rank:number;isOwn:boolean};
export function formatDokuTime(ms:number,lang:string){const ticks=Math.round(ms/10),minutes=Math.floor(ticks/6000),seconds=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});return minutes+':'+seconds.format(ticks%6000/100).padStart(5,'0');}
export const dokuTier=(r:DokuMetrics)=>r.hints?2:r.checks?1:0;
const integer=(v:unknown,min:number,max:number)=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
export function dokuFinalResult(run:Run):DokuResult|null{
 if(!finished(run)||run.autoNotes||!integer(Math.round(run.elapsed),1000,86400000)||!integer(run.checks,0,100000)||!integer(run.hints,0,100000))return null;
 return {elapsedMs:Math.round(run.elapsed),checks:run.checks,hints:run.hints,solution:run.values.join('')};
}
const valid=(r:DokuEntry)=>r&&integer(r.rank,1,Number.MAX_SAFE_INTEGER)&&integer(r.elapsedMs,1000,86400000)&&integer(r.checks,0,100000)&&integer(r.hints,0,100000)&&r.tier===dokuTier(r)&&typeof r.isOwn==='boolean';
export function createDokuLeaderboardApi(base:string,request:typeof fetch=fetch){
 const path=base.replace(/\/$/,'')+'/api/v1/games/doku';
 async function call(route:string,body?:unknown){
  const response=await request(path+route,{method:body===undefined?'GET':'POST',credentials:'omit',referrerPolicy:'no-referrer',...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(8000)});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw new LeaderboardError(typeof data.error==='string'?data.error:'unavailable');}return response.json();
 }
 return {
  async daily():Promise<DokuDailyTask>{const data=await call('/daily/');if(!validDailyTask(data))throw new LeaderboardError('invalid_response');return data;},
  async start(difficulty:Difficulty,seed:number,day?:string):Promise<string|null>{try{const data=await call('/tickets/',{board:dokuBoard(difficulty,day),seed});return typeof data.ticket==='string'&&/^[a-f0-9]{64}$/.test(data.ticket)?data.ticket:null;}catch{return null;}},
  async list(difficulty:Difficulty,period:LeaderboardPeriod,ownRun?:string,day?:string):Promise<{entries:DokuEntry[];ownRun:DokuEntry|null}>{
   const data=await call('/leaderboard/?'+new URLSearchParams({...dokuBoard(difficulty,day),period,...(ownRun?{ownRun}:{})}));
   if(!Array.isArray(data.entries)||data.entries.length>100||!data.entries.every((r:DokuEntry,i:number)=>valid(r)&&r.rank===i+1)||(data.ownRun!==null&&(!valid(data.ownRun)||!data.ownRun.isOwn)))throw new LeaderboardError('invalid_response');return data;
  },
  async preview(difficulty:Difficulty,period:LeaderboardPeriod,result:DokuMetrics,day?:string):Promise<{rank:number;entries:DokuEntry[]}>{
   const data=await call('/preview/',{board:dokuBoard(difficulty,day),period,elapsedMs:result.elapsedMs,checks:result.checks,hints:result.hints});
   if(!integer(data.rank,1,Number.MAX_SAFE_INTEGER)||!Array.isArray(data.entries)||data.entries.length>5||!data.entries.every(valid)||data.entries.filter((r:DokuEntry)=>r.isOwn).length!==1||!data.entries.some((r:DokuEntry)=>r.isOwn&&r.rank===data.rank))throw new LeaderboardError('invalid_response');return data;
  },
  async submit(ticket:string,result:DokuResult):Promise<string>{const data=await call('/runs/',{ticket,result});if(typeof data.runId!=='string'||! /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.runId))throw new LeaderboardError('invalid_response');return data.runId;},
 };
}
