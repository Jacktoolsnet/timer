import {ApiError,object} from './http.js';
export const INVADERS_BOARD={game:'jackinvaders',mode:'classic',track:'formation',ruleset:'classic3d-v3'} as const;
export function invadersBoard(value:unknown){
 const b=object(value,['game','mode','track','ruleset']);
 if(!Object.entries(INVADERS_BOARD).every(([k,v])=>b[k]===v))throw new ApiError(400,'invaders_board_invalid');
 return INVADERS_BOARD;
}
function integer(value:unknown,min:number,max:number){
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw new ApiError(400,'invaders_result_invalid');return value;
}
export const invadersSeed=(value:unknown)=>integer(value,0,4294967295);
export function invadersRank(value:unknown){
 const b=object(value,['points','wave','kills']);
 return {points:integer(b.points,0,1000000000),wave:integer(b.wave,1,4000),kills:integer(b.kills,0,128000)};
}
/** Generous score/time envelopes, not authoritative replay or anti-cheat proof. */
export function invadersResult(value:unknown){
 const b=object(value,['points','wave','kills','elapsedMs','shots','ufoKills','hits','reason']);
 const rank=invadersRank({points:b.points,wave:b.wave,kills:b.kills});
 const elapsedMs=integer(b.elapsedMs,1,21600000),shots=integer(b.shots,0,1000000),ufoKills=integer(b.ufoKills,0,100000),hits=integer(b.hits,0,100000);
 if(!['lives','invasion'].includes(String(b.reason)))throw new ApiError(400,'invaders_result_invalid');
 const completed=rank.wave-1,currentKills=rank.kills-completed*32;
 // At most one capsule per wave; the earliest drop follows twelve defeats.
 const maxRepairs=completed+Number(currentKills>=12);
 // A piercing pulse can hit four formation layers plus a bonus ship.
 // Rapid double fire is bounded by two beams per 80 ms.
 const base=completed*560+completed*rank.wave*50;
 if(currentKills<0||currentKills>32||shots*5<rank.kills+ufoKills||shots>2*(Math.floor(elapsedMs/80)+3)||
  ufoKills>Math.floor(elapsedMs/17000)+1||rank.points<base+currentKills*10+ufoKills*100||
  rank.points>base+Math.min(560,currentKills*30)+ufoKills*200||
  hits>3+maxRepairs||(b.reason==='lives'?hits<3:hits>=3+maxRepairs))throw new ApiError(400,'invaders_result_implausible');
 return {...rank,elapsedMs,shots,ufoKills,hits,reason:b.reason as 'lives'|'invasion'};
}
