import {ApiError,object} from './http.js';
export const RACER_BOARD={game:'jacktools-racer',mode:'endless',track:'procedural',ruleset:'endless-v1'} as const;
export const SPEEDWAY_BOARD={game:'jacktools-racer',mode:'circuit',track:'jacktools-speedway',ruleset:'speedway-v1'} as const;
export const SPEEDWAY_DISTANCE_MM=Math.round((2*(500+Math.PI*400))*6*1000);
export const CIRCUIT_BOARD={game:'jacktools-racer',mode:'circuit',track:'neon-ring',ruleset:'neon-ring-v1'} as const;
// Locked to Neon Ring v1, 3 × 3506.231215428679 m. Geometry changes need a new ruleset.
export const CIRCUIT_DISTANCE_MM=10518694,CIRCUIT_TIME_SCORE=21600000;
export const RACER_TIMEZONE='Europe/Berlin';
export const RACER_PERIODS=['today','week','month','all'] as const;
export type RacerPeriod=typeof RACER_PERIODS[number];
export function board(value:unknown){
 const input=object(value,['game','mode','track','ruleset']);
 const selected=[RACER_BOARD,CIRCUIT_BOARD,SPEEDWAY_BOARD].find(candidate=>Object.entries(candidate).every(([key,value])=>input[key]===value));
 if(!selected)throw new ApiError(400,'racer_board_invalid');
 return selected;
}
function integer(value:unknown,min:number,max:number){
 if(typeof value!=='number'||!Number.isSafeInteger(value)||value<min||value>max)throw new ApiError(400,'racer_result_invalid');
 return value;
}
export const racerSeed=(value:unknown)=>integer(value,0,4294967295);
export function racerResult(value:unknown,selected:ReturnType<typeof board>=RACER_BOARD){
 const b=object(value,['points','distanceMm','checkpoints','elapsedMs','overtakes','nearMisses','missions','collisions','maxSpeedKmh']);
 const points=integer(b.points,0,1000000000),distanceMm=integer(b.distanceMm,0,15000000000);
 const checkpoints=integer(b.checkpoints,0,10000),elapsedMs=integer(b.elapsedMs,1,21600000);
 const overtakes=integer(b.overtakes,0,100000),nearMisses=integer(b.nearMisses,0,overtakes);
 const missions=integer(b.missions,0,20000),collisions=integer(b.collisions,0,100000),maxSpeedKmh=integer(b.maxSpeedKmh,0,2500);
 const metres=distanceMm/1000,seconds=elapsedMs/1000;
 if(selected.mode==='circuit'){
  const distance=selected.track==='jacktools-speedway'?SPEEDWAY_DISTANCE_MM:CIRCUIT_DISTANCE_MM,laps=selected.track==='jacktools-speedway'?6:3;
  if(distanceMm!==distance||checkpoints!==laps||points!==CIRCUIT_TIME_SCORE-elapsedMs||
   elapsedMs<Math.ceil(distance/(385/3.6))||missions!==0||overtakes!==0||nearMisses!==0||maxSpeedKmh>385||
   metres>seconds*(maxSpeedKmh/3.6)+1||collisions>seconds*4+1)throw new ApiError(400,'racer_result_implausible');
  return {points,distanceMm,checkpoints,elapsedMs};
 }

 let gate=0,maxSeconds=45;
 for(let n=1;n<=checkpoints;n++){
  gate+=Math.min(2500,1500+200*(n-1));
  maxSeconds+=Math.max(25,30-Math.floor((n-1)/2))+8;
 }
 // At most one +3 s choice per 450 m pad cell, earliest start at 280 m.
 // The server intentionally does not trust or need a client layout seed.
 maxSeconds+=Math.max(0,Math.floor((metres-280+.00001)/450)+1)*3;
 const next=gate+Math.min(2500,1500+200*checkpoints);
 const base=Math.floor(metres/10)+checkpoints*500+missions*750;
 // Deliberately generous envelopes, not a claim of authoritative replay verification.
 if(metres+.01<gate||metres>=next+.01||nearMisses>overtakes||
  missions>Math.floor(metres/1200)+1||overtakes>seconds*4+9||collisions>seconds*4+1||
  metres>seconds*(maxSpeedKmh/3.6)+1||seconds+collisions*2<44.98||
  seconds>maxSeconds+.1||points<base+overtakes*100-1||points>base+overtakes*1500+1||
  (metres===0&&(maxSpeedKmh!==0||points!==0||overtakes!==0||missions!==0)))throw new ApiError(400,'racer_result_implausible');
 return {points,distanceMm,checkpoints,elapsedMs};
}
