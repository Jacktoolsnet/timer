import type {Difficulty} from './doku-puzzle.js';
export function dokuDay(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const part=(type:string)=>parts.find(p=>p.type===type)!.value;
 return `${part('year')}-${part('month')}-${part('day')}`;
}
export function validDokuDay(value:unknown):value is string{
 return typeof value==='string'&&/^20\d\d-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
}
export function dailyDifficulty(day:string):Difficulty{return (['easy','medium','hard'] as const)[Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%3];}
