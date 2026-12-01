/** No storage, cookies, names, device identity or background result uploads. */
export const RACER_BOARD={game:'jacktools-racer',mode:'endless',track:'procedural',ruleset:'endless-v1'} as const;
export const CIRCUIT_BOARD={game:'jacktools-racer',mode:'circuit',track:'neon-ring',ruleset:'neon-ring-v1'} as const;
export const SPEEDWAY_BOARD={game:'jacktools-racer',mode:'circuit',track:'jacktools-speedway',ruleset:'speedway-v1'} as const;
export type RacerBoard=typeof RACER_BOARD|typeof CIRCUIT_BOARD|typeof SPEEDWAY_BOARD;
export const LEADERBOARD_PERIODS=['today','week','month','all'] as const;
export type LeaderboardPeriod=typeof LEADERBOARD_PERIODS[number];
export type RunResult={points:number;distanceMm:number;checkpoints:number;elapsedMs:number;overtakes:number;nearMisses:number;missions:number;collisions:number;maxSpeedKmh:number};
export type RankedRun={rank:number;points:number;distanceMm:number;checkpoints:number;elapsedMs:number;isOwn:boolean};
export type PreviewEntry=Pick<RankedRun,'rank'|'points'|'distanceMm'|'isOwn'>;
export type RankPreview={rank:number;entries:PreviewEntry[]};
export type Leaderboard={entries:RankedRun[];ownRun:RankedRun|null};
export class LeaderboardError extends Error{code:string;constructor(code:string){super(code);this.code=code;}}
export function createLeaderboardApi(base:string,request:typeof fetch=fetch,selected:RacerBoard=RACER_BOARD){
 // Astro's trailingSlash: always rejects extensionless dev requests before Vite's proxy.
 // Express accepts these slash-terminated paths in production as well.
 const path=base.replace(/\/$/,'')+'/api/v1/games/racer';
 async function call(route:string,body?:unknown){
  const response=await request(path+route,{method:body===undefined?'GET':'POST',credentials:'omit',referrerPolicy:'no-referrer',
   ...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),signal:AbortSignal.timeout(8000)});
  if(!response.ok){const data=await response.json().catch(()=>({}));throw new LeaderboardError(typeof data.error==='string'?data.error:'unavailable');}
  return response.json();
 }
 return {
  async start(seed:number):Promise<string|null>{try{const data=await call('/tickets/',{board:selected,seed});return typeof data.ticket==='string'&&/^[a-f0-9]{64}$/.test(data.ticket)?data.ticket:null;}catch{return null;}},
  async preview(period:LeaderboardPeriod,result:Pick<RunResult,'points'|'distanceMm'>):Promise<RankPreview>{
   const data=await call('/preview/',{board:selected,period,points:result.points,distanceMm:result.distanceMm});
   const valid=(r:PreviewEntry)=>r&&Number.isSafeInteger(r.rank)&&r.rank>0&&Number.isSafeInteger(r.points)&&r.points>=0&&Number.isSafeInteger(r.distanceMm)&&r.distanceMm>=0&&typeof r.isOwn==='boolean';
   if(!Number.isSafeInteger(data.rank)||data.rank<1||!Array.isArray(data.entries)||data.entries.length>5||!data.entries.every(valid)||
    data.entries.filter((r:PreviewEntry)=>r.isOwn).length!==1||!data.entries.some((r:PreviewEntry)=>r.isOwn&&r.rank===data.rank))throw new LeaderboardError('invalid_response');
   return data;
  },
  async submit(ticket:string,result:RunResult):Promise<string>{const data=await call('/runs/',{ticket,result});if(typeof data.runId!=='string'||!/^[0-9a-f-]{36}$/.test(data.runId))throw new LeaderboardError('invalid_response');return data.runId;},
  async list(period:LeaderboardPeriod,ownRun?:string):Promise<Leaderboard>{
   const query=new URLSearchParams({...selected,period,...(ownRun?{ownRun}:{})});
   const data=await call('/leaderboard/?'+query);
   if(!Array.isArray(data.entries)||data.entries.length>100)throw new LeaderboardError('invalid_response');
   const valid=(r:RankedRun)=>r&&['rank','points','distanceMm','checkpoints','elapsedMs'].every(k=>Number.isSafeInteger(r[k as keyof RankedRun])&&Number(r[k as keyof RankedRun])>=0)&&typeof r.isOwn==='boolean';
   if(!data.entries.every(valid)||(data.ownRun!==null&&!valid(data.ownRun)))throw new LeaderboardError('invalid_response');
   return data;
  },
 };
}
