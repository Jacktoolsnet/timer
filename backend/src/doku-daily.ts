import type {Database} from './database.js';
import type {Difficulty} from './doku-puzzle.js';
import {token} from './security.js';
import {ApiError} from './http.js';
import {DOKU_RULESET} from './doku-validation.js';
import {dokuDay,dailyDifficulty} from './doku-calendar.js';
export async function readDokuDaily(db:Database,day:string){
 const row=(await db.query<{day:string;difficulty:Difficulty;seed:string;ruleset:string}>("SELECT to_char(day,'YYYY-MM-DD') AS day,difficulty,seed,ruleset FROM jt_doku_daily WHERE day=$1",[day])).rows[0];
 if(!row||row.ruleset!==DOKU_RULESET)throw new ApiError(404,'doku_daily_missing');
 return {day:row.day,difficulty:row.difficulty,seed:Number(row.seed),ruleset:row.ruleset,timezone:'Europe/Berlin'};
}
export async function currentDokuDaily(db:Database){
 const day=dokuDay();
 // The unique day key settles simultaneous first requests across backend instances.
 await db.query('INSERT INTO jt_doku_daily(day,difficulty,seed,ruleset) VALUES($1,$2,$3,$4) ON CONFLICT(day) DO NOTHING',[day,dailyDifficulty(day),parseInt(token().slice(0,8),16),DOKU_RULESET]);
 return readDokuDaily(db,day);
}
