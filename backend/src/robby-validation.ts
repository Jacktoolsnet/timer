import {ApiError,object} from './http.js';
export const ROBBY_RULESET='workshop-v1';
export const ROBBY_MAX_POINTS=[...Array<number>(24).fill(800),1000,...Array<number>(5).fill(800),...Array<number>(4).fill(800),1000,...Array<number>(5).fill(800),...Array<number>(4).fill(800),1000,...Array<number>(5).fill(800),1000,1100,1000,1100,1200,1100,1250,1100,1300,1750,1000,1100,1000,1100,1200,1000,1250,2100,1050,1750,1000,1100,1000,1000,1450,1050,1250,1850,1150,1750,1050,1250,1000,1300,1200,1100,1200,2600,1350,1750,1050,1250,1050,1200,2600,1250,1350,1150,1750,1850];
export const ROBBY_LEVEL_COUNT=ROBBY_MAX_POINTS.length;
export function robbyBoard(value:unknown){
 const b=object(value,['game','mode','track','ruleset']);
 if(b.game!=='robby-quest'||b.mode!=='level'||b.ruleset!==ROBBY_RULESET||typeof b.track!=='string'||(!/^level-(?:0[1-9]|[1-9][0-9]|100)$/.test(b.track)||Number(b.track.slice(6))>ROBBY_LEVEL_COUNT))throw new ApiError(400,'robby_board_invalid');
 return {game:'robby-quest',mode:'level',track:b.track,ruleset:ROBBY_RULESET};
}
function integer(value:unknown,min:number,max:number){
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw new ApiError(400,'robby_result_invalid');return value;
}
/** Plausibility bounds only: the browser simulation is not an authoritative replay. */
export function robbyResult(value:unknown,track:string){
 const b=object(value,['points','steps','elapsedMs']);
 const points=integer(b.points,800,ROBBY_MAX_POINTS[Number(track.slice(6))-1]??800),steps=integer(b.steps,1,480000),elapsedMs=integer(b.elapsedMs,180,86400000);
 if(points%25||elapsedMs%180||steps>elapsedMs/180)throw new ApiError(400,'robby_result_implausible');
 return {points,steps,elapsedMs};
}
