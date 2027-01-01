import {FIGHTER_LEVELS,type FighterLevel,type FighterAnswer} from './calcu-fighter-engine';
export const FIGHTER_PERIODS=['today','week','month','all'] as const;
export type FighterPeriod=typeof FIGHTER_PERIODS[number];
export type FighterEntry={rank:number;correct:number;responseMs:number;isOwn?:boolean;difficulty?:FighterLevel;publishedAt?:string};
export function fighterTime(ms:number,lang:string){return new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2}).format(ms/1000)+' s';}
function validEntry(value:FighterEntry){return value&&Number.isSafeInteger(value.rank)&&value.rank>0&&Number.isSafeInteger(value.correct)&&value.correct>=0&&value.correct<=10&&Number.isSafeInteger(value.responseMs)&&value.responseMs>=10&&value.responseMs<=200000;}
export function fighterApi(base=''){
 const root=base.replace(/\/$/,'')+'/api/v1/games/calcu-fighter';
 async function call(path:string,body?:unknown){const response=await fetch(root+path,{method:body===undefined?'GET':'POST',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});if(!response.ok)throw new Error('unavailable');return response.json();}
 return {
  async start(difficulty:FighterLevel,seed:number){const r=await call('/tickets/',{difficulty,seed});if(typeof r.ticket!=='string'||! /^[a-f0-9]{64}$/.test(r.ticket))throw new Error('invalid_ticket');return r.ticket as string;},
  async list(difficulty:FighterLevel,period:FighterPeriod){const r=await call('/leaderboard/?'+new URLSearchParams({difficulty,period}));if(!Array.isArray(r.entries)||r.entries.length>100||!r.entries.every((e:FighterEntry,i:number)=>validEntry(e)&&e.rank===i+1))throw new Error('invalid_response');return r.entries as FighterEntry[];},
  async recent(){const r=await call('/recent/');if(!Array.isArray(r.entries)||r.entries.length>10||!r.entries.every((e:FighterEntry)=>validEntry(e)&&FIGHTER_LEVELS.includes(e.difficulty!)&&typeof e.publishedAt==='string'&&Number.isFinite(Date.parse(e.publishedAt))))throw new Error('invalid_response');return r.entries as FighterEntry[];},
  async preview(difficulty:FighterLevel,correct:number,responseMs:number){const r=await call('/preview/',{difficulty,correct,responseMs});if(!Number.isSafeInteger(r.rank)||r.rank<1||!Array.isArray(r.entries)||r.entries.length>5||!r.entries.every(validEntry)||r.entries.filter((e:FighterEntry)=>e.isOwn===true).length!==1)throw new Error('invalid_response');return r as {rank:number;entries:FighterEntry[]};},
  async publish(ticket:string,answers:FighterAnswer[]){const r=await call('/runs/',{ticket,answers});if(typeof r.runId!=='string'||! /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r.runId))throw new Error('invalid_response');return r.runId as string;},
 };
}
export function fighterRows(body:HTMLElement,rows:FighterEntry[],lang:string){
 body.replaceChildren();for(const entry of rows){const row=document.createElement('tr');if(entry.isOwn)row.dataset.own='true';for(const text of [String(entry.rank),entry.correct+' / 10',fighterTime(entry.responseMs,lang)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}body.append(row);}
}

export type {FighterLevel} from "./calcu-fighter-engine";
