import {validDokuDay} from './doku-calendar.js';
import {ApiError,object} from './http.js';
import {dokuGivens,type Difficulty} from './doku-puzzle.js';
export const DOKU_RULESET='sudoku-v1';
export function dokuBoard(value:unknown){
 const b=object(value,['game','mode','track','ruleset','day']);
 if(b.game!=='jackdoku'||(b.mode!=='random'&&b.mode!=='daily')||(typeof b.track!=='string'||!['easy','medium','hard'].includes(b.track))||b.ruleset!==DOKU_RULESET)throw new ApiError(400,'doku_board_invalid');
 if(b.mode==='daily'?!validDokuDay(b.day):b.day!==undefined)throw new ApiError(400,'doku_board_invalid');
 return {game:'jackdoku',mode:b.mode as 'random'|'daily',track:b.track as Difficulty,ruleset:DOKU_RULESET,...(b.mode==='daily'?{day:b.day as string}:{})};
}
export function dokuInteger(value:unknown,min:number,max:number){
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw new ApiError(400,'doku_result_invalid');return value;
}
export function dokuMetrics(value:unknown){
 const b=object(value,['elapsedMs','checks','hints']);
 return {elapsedMs:dokuInteger(b.elapsedMs,1000,86400000),checks:dokuInteger(b.checks,0,100000),hints:dokuInteger(b.hints,0,100000)};
}
export function dokuTier(r:{checks:number;hints:number}){return r.hints>0?2:r.checks>0?1:0;}
/** Proves completion of the issued puzzle, not an authoritative input/time replay. */
export function dokuResult(value:unknown,difficulty:Difficulty,seed:number){
 const b=object(value,['elapsedMs','checks','hints','solution']);
 const result=dokuMetrics({elapsedMs:b.elapsedMs,checks:b.checks,hints:b.hints});
 if(typeof b.solution!=='string'||! /^[1-9]{81}$/.test(b.solution))throw new ApiError(400,'doku_result_incomplete');
 const values=[...b.solution].map(Number),givens=dokuGivens(difficulty,seed);
 if(givens.some((v,i)=>v&&values[i]!==v))throw new ApiError(400,'doku_result_incomplete');
 for(let unit=0;unit<9;unit++){
  const row=values.slice(unit*9,unit*9+9),col=Array.from({length:9},(_,i)=>values[i*9+unit]);
  const block=Array.from({length:9},(_,i)=>values[(Math.floor(unit/3)*3+Math.floor(i/3))*9+unit%3*3+i%3]);
  if([row,col,block].some(v=>new Set(v).size!==9))throw new ApiError(400,'doku_result_incomplete');
 }
 return result;
}
