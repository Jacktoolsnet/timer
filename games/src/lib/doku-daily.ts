import type {Difficulty,Run} from './jackdoku-engine.ts';
export const DAILY_RUN_KEY='jacktools.jackdoku.daily.v1';
export type DokuDailyTask={day:string;difficulty:Difficulty;seed:number;ruleset:'sudoku-v1';timezone:'Europe/Berlin'};
export function validDokuDay(value:unknown):value is string{
 return typeof value==='string'&&/^20\d\d-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
}
export function validDailyTask(value:unknown):value is DokuDailyTask{
 if(!value||typeof value!=='object')return false;const t=value as DokuDailyTask;
 return validDokuDay(t.day)&&['easy','medium','hard'].includes(t.difficulty)&&Number.isSafeInteger(t.seed)&&t.seed>=0&&t.seed<=0xffffffff&&t.ruleset==='sudoku-v1'&&t.timezone==='Europe/Berlin';
}
export const dailyRunTask=(run:Run):DokuDailyTask|null=>run.daily?{day:run.daily.day,difficulty:run.difficulty,seed:run.seed,ruleset:run.daily.ruleset,timezone:'Europe/Berlin'}:null;
export const dailyDate=(day:string,lang:string)=>new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
