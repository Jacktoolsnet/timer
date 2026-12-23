import {LeaderboardError,type LeaderboardPeriod} from './racer-leaderboard.ts';
import {ROBBY_LEVEL_COUNT,ROBBY_TICK,type RobbySnapshot} from './robby-engine.ts';
export {LEADERBOARD_PERIODS,LeaderboardError,type LeaderboardPeriod} from './racer-leaderboard.ts';
export const ROBBY_RULESET='workshop-v1';
export function robbyBoard(level:number){
 if(!Number.isInteger(level)||level<0||level>=ROBBY_LEVEL_COUNT)throw new Error('invalid_level');
 return {game:'robby-quest',mode:'level',track:'level-'+String(level+1).padStart(2,'0'),ruleset:ROBBY_RULESET};
}
export type RobbyResult={points:number;steps:number;elapsedMs:number};
export type RobbyOverview={level:number;entries:RobbyEntry[]}[];
export type RobbyEntry=RobbyResult&{rank:number;isOwn:boolean};
export function robbyFinalResult(game:RobbySnapshot,steps:number):RobbyResult|null{
 if(game.phase!=='won'||game.hearts!==game.total)return null;
 return {points:game.score??0,steps,elapsedMs:Math.round(game.tick*ROBBY_TICK*1000)};
}
/** Conveyors can move after a blocked input, but do not count as a player's step. */
export function robbyOwnStep(beforeMoves:number,game:Pick<RobbySnapshot,'moves'>&{events:{kind:string}[]},hasInput:boolean){
 return hasInput&&!game.events.some(e=>e.kind==='convey')?Math.max(0,game.moves-beforeMoves):0;
}
const integer=(n:unknown,min:number,max:number)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
const valid=(r:RobbyEntry)=>r&&integer(r.rank,1,Number.MAX_SAFE_INTEGER)&&integer(r.points,800,100000)&&integer(r.steps,1,480000)&&integer(r.elapsedMs,180,86400000)&&typeof r.isOwn==='boolean';
export function createRobbyLeaderboardApi(base:string,request:typeof fetch=fetch){
 const path=base.replace(/\/$/,'')+'/api/v1/games/robby';
 async function call(route:string,body?:unknown){
  const response=await request(path+route,{method:body===undefined?'GET':'POST',credentials:'omit',referrerPolicy:'no-referrer',...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(8000)});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw new LeaderboardError(typeof data.error==='string'?data.error:'unavailable');}return response.json();
 }
 return {
  async start(level:number):Promise<string|null>{try{const data=await call('/tickets/',{board:robbyBoard(level)});return typeof data.ticket==='string'&&/^[a-f0-9]{64}$/.test(data.ticket)?data.ticket:null;}catch{return null;}},
  async overview(period:LeaderboardPeriod):Promise<RobbyOverview>{
   const {track:_,...board}=robbyBoard(0);
   const data=await call('/overview/?'+new URLSearchParams({...board,period}));
   if(!Array.isArray(data.levels)||data.levels.length!==ROBBY_LEVEL_COUNT||!data.levels.every((item:{level:number;entries:RobbyEntry[]},i:number)=>item&&item.level===i&&Array.isArray(item.entries)&&item.entries.length<=3&&item.entries.every((r,j)=>valid(r)&&r.rank===j+1&&!r.isOwn)))throw new LeaderboardError('invalid_response');
   return data.levels;
  },
  async list(level:number,period:LeaderboardPeriod,ownRun?:string):Promise<{entries:RobbyEntry[];ownRun:RobbyEntry|null}>{
   const data=await call('/leaderboard/?'+new URLSearchParams({...robbyBoard(level),period,...(ownRun?{ownRun}:{})}));
   if(!Array.isArray(data.entries)||data.entries.length>100||!data.entries.every(valid)||(data.ownRun!==null&&!valid(data.ownRun)))throw new LeaderboardError('invalid_response');return data;
  },
  async preview(level:number,period:LeaderboardPeriod,result:RobbyResult):Promise<{rank:number;entries:RobbyEntry[]}>{
   const data=await call('/preview/',{board:robbyBoard(level),period,...result});
   if(!integer(data.rank,1,Number.MAX_SAFE_INTEGER)||!Array.isArray(data.entries)||data.entries.length>5||!data.entries.every(valid)||data.entries.filter((r:RobbyEntry)=>r.isOwn).length!==1||!data.entries.some((r:RobbyEntry)=>r.isOwn&&r.rank===data.rank))throw new LeaderboardError('invalid_response');return data;
  },
  async submit(ticket:string,result:RobbyResult):Promise<string>{const data=await call('/runs/',{ticket,result});if(typeof data.runId!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(data.runId))throw new LeaderboardError('invalid_response');return data.runId;},
 };
}
