import {validDokuDay} from './doku-daily.ts';
export type RecentGame='racer'|'invaders'|'robby'|'doku';
export type RecentRun={board:{game:string;mode:string;track:string;ruleset:string;day?:string};rank:number;publishedAt:string;elapsedMs:number;points?:number;distanceMm?:number;checkpoints?:number;steps?:number;wave?:number;kills?:number;checks?:number;hints?:number};
const integer=(n:unknown,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
export function validRecentRun(value:unknown,game:RecentGame):value is RecentRun{
 if(!value||typeof value!=='object')return false;const r=value as RecentRun,b=r.board;
 if(!b||b.game!=={racer:'jacktools-racer',invaders:'jackinvaders',robby:'robby-quest',doku:'jackdoku'}[game]||typeof b.ruleset!=='string'||!b.ruleset||b.ruleset.length>64||!integer(r.rank,1)||!integer(r.elapsedMs,1,86400000)||typeof r.publishedAt!=='string'||!/^20\d\d-\d\d-\d\dT/.test(r.publishedAt)||!Number.isFinite(Date.parse(r.publishedAt)))return false;
 if(game==='doku')return ['easy','medium','hard'].includes(b.track)&&((b.mode==='random'&&b.day===undefined)||(b.mode==='daily'&&validDokuDay(b.day)))&&integer(r.checks,0,100000)&&integer(r.hints,0,100000);
 if(!integer(r.points,0,1000000000)||b.day!==undefined)return false;
 if(game==='robby')return b.mode==='level'&&/^level-(?:0[1-9]|[1-9][0-9]|100)$/.test(b.track)&&integer(r.steps,1,480000);
 if(game==='invaders')return b.mode==='classic'&&b.track==='formation'&&integer(r.wave,1,4000)&&integer(r.kills,0,128000);
 return ((b.mode==='endless'&&b.track==='procedural')||(b.mode==='circuit'&&['neon-ring','jacktools-speedway'].includes(b.track)))&&integer(r.distanceMm,0,15000000000)&&integer(r.checkpoints,0,10000);
}
export async function readRecentRuns(base:string,game:RecentGame,request:typeof fetch=fetch):Promise<RecentRun[]>{
 const response=await request(base.replace(/\/$/,'')+'/api/v1/games/'+game+'/recent/',{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error('recent_unavailable');const data=await response.json();
 if(!Array.isArray(data.entries)||data.entries.length>10||!data.entries.every((r:unknown)=>validRecentRun(r,game))||data.entries.some((r:RecentRun,i:number)=>i>0&&Date.parse(r.publishedAt)>Date.parse(data.entries[i-1].publishedAt)))throw Error('recent_invalid');
 return data.entries;
}
