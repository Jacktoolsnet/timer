import {TIME_PAD_SECONDS} from './boost-layout.ts';
import {createMissions,stepMissions} from './race-missions.ts';
import {createRaceScore,stepRaceScore} from './race-score.ts';
import {cornerSpeed} from './race-course.ts';
import {createRace,stepRace,FIXED_STEP,CAR_GAP,CAR_WIDTH,MAX_SPEED,type Controls} from './race-engine.ts';
export const START_TIME=45,COUNTDOWN=3,MAX_BANK=45;
export const sectionLength=(section:number)=>Math.min(2500,1500+200*(Math.max(1,section)-1));
export const checkpointBonus=(completed:number)=>Math.max(25,30-Math.floor((Math.max(1,completed)-1)/2));
export const COLLISION_PENALTY=2;
/** Compensate the NEXT section's bends, not the landscape name or the player's mistakes. */
export function sectionTimeExtra(start:number,length:number,seed:number){
 let extra=0;
 for(let d=0;d<length;d+=25){const metres=Math.min(25,length-d),pace=Math.max(140/3.6,cornerSpeed(start+d+metres/2,seed));extra+=metres/pace-metres/MAX_SPEED;}
 return Math.min(8,Math.max(0,Math.round(extra*.8*10)/10));
}
export function createCheckpointRun(seed=8417){
 const race=createRace(seed),score=createRaceScore();
 return {race,score,missions:createMissions(race,score),phase:'countdown' as 'countdown'|'racing'|'finished',countdown:COUNTDOWN,timeLeft:START_TIME,
  section:1,completed:0,sectionStart:0,nextDistance:sectionLength(1),previousCheckpoint:null as number|null,
  lastBonus:0,bonusRemaining:0,goRemaining:0,collisionContacts:new Set<number>(),collisions:0,penaltySeconds:0,penaltyRemaining:0};
}
export type CheckpointRun=ReturnType<typeof createCheckpointRun>;
/** Resume uses the same frozen pre-race state, preserving the entire ongoing run. */
export function resumeCheckpointRun(run:CheckpointRun){
 if(run.phase==='finished')return false;
 run.phase='countdown';run.countdown=COUNTDOWN;run.goRemaining=0;return true;
}
/** Called only while unpaused. Simulation, countdown and clock share the same time base. */
export function stepCheckpointRun(run:CheckpointRun,input:Controls,dt:number){
 if(run.phase==='finished'||!Number.isFinite(dt)||dt<=0)return;
 let remaining=Math.min(dt,1);
 if(run.phase==='countdown'){
  const used=Math.min(remaining,run.countdown);run.countdown=Math.max(0,run.countdown-used);remaining-=used;
  if(run.countdown<1e-8){run.countdown=0;run.phase='racing';run.goRemaining=.8;}else return;
 }
 while(remaining>1e-8&&run.phase==='racing'){
  const slice=Math.min(FIXED_STEP,remaining,run.timeLeft);
  if(slice<=1e-8){run.timeLeft=0;run.phase='finished';break;}
  const timePads=run.race.timePadCount;
  stepRace(run.race,input,slice);remaining-=slice;run.timeLeft=Math.max(0,run.timeLeft-slice);
  if(run.race.timePadCount>timePads)run.timeLeft=Math.min(MAX_BANK,run.timeLeft+(run.race.timePadCount-timePads)*TIME_PAD_SECONDS);
  run.penaltyRemaining=Math.max(0,run.penaltyRemaining-slice);
  run.goRemaining=Math.max(0,run.goRemaining-slice);run.bonusRemaining=Math.max(0,run.bonusRemaining-slice);
  if(run.race.distance>=run.nextDistance-1e-8){
   run.completed++;run.section++;run.previousCheckpoint=run.nextDistance;run.sectionStart=run.nextDistance;
   run.nextDistance+=sectionLength(run.section);
   run.lastBonus=Math.min(checkpointBonus(run.completed)+sectionTimeExtra(run.sectionStart,sectionLength(run.section),run.race.courseSeed),Math.max(0,MAX_BANK-run.timeLeft));
   run.timeLeft+=run.lastBonus;run.bonusRemaining=2.5;
  }
  // Latch each physical encounter until clearly separated, independent of the audiovisual cooldown.
  for(const id of run.collisionContacts){
   const car=run.race.traffic.find(car=>car.id===id);
   if(!car||Math.abs(car.distance-run.race.distance)>CAR_GAP+1||Math.abs(car.offset-run.race.offset)>CAR_WIDTH+.6)run.collisionContacts.delete(id);
  }
  for(const car of run.race.traffic){
   // The physics marks front/side impacts individually; an AI rear bump never charges the player.
   if(car.playerHit&&!run.collisionContacts.has(car.id)){
    run.collisionContacts.add(car.id);run.collisions++;run.penaltySeconds+=COLLISION_PENALTY;run.penaltyRemaining=.8;
    run.timeLeft=Math.max(0,run.timeLeft-COLLISION_PENALTY);
   }
  }
  stepRaceScore(run.score,run.race,slice,run.completed);
  stepMissions(run.missions,run.race,run.score,slice);
  // Reaching the gate exactly as the clock hits zero still earns the bonus.
  if(run.timeLeft<=1e-8){run.timeLeft=0;run.phase='finished';}
 }
}
export const remainingDistance=(run:CheckpointRun)=>Math.max(0,run.nextDistance-run.race.distance);
export const sectionProgress=(run:CheckpointRun)=>Math.max(0,Math.min(1,(run.race.distance-run.sectionStart)/(run.nextDistance-run.sectionStart)));
