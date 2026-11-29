import {createMissions,stepMissions} from './race-missions.ts';
import {createRaceScore,stepRaceScore} from './race-score.ts';
import {createRace,stepRace,FIXED_STEP,type Controls} from './race-engine.ts';
export const START_TIME=45,COUNTDOWN=3,MAX_BANK=60;
export const sectionLength=(section:number)=>Math.min(1800,1500+100*(Math.max(1,section)-1));
export const checkpointBonus=(completed:number)=>Math.max(25,28-Math.floor((Math.max(1,completed)-1)/3));
export function createCheckpointRun(seed=8417){
 const race=createRace(seed),score=createRaceScore();
 return {race,score,missions:createMissions(race,score),phase:'countdown' as 'countdown'|'racing'|'finished',countdown:COUNTDOWN,timeLeft:START_TIME,
  section:1,completed:0,sectionStart:0,nextDistance:sectionLength(1),previousCheckpoint:null as number|null,
  lastBonus:0,bonusRemaining:0,goRemaining:0};
}
export type CheckpointRun=ReturnType<typeof createCheckpointRun>;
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
  stepRace(run.race,input,slice);remaining-=slice;run.timeLeft=Math.max(0,run.timeLeft-slice);
  run.goRemaining=Math.max(0,run.goRemaining-slice);run.bonusRemaining=Math.max(0,run.bonusRemaining-slice);
  if(run.race.distance>=run.nextDistance-1e-8){
   run.completed++;run.section++;run.previousCheckpoint=run.nextDistance;run.sectionStart=run.nextDistance;
   run.nextDistance+=sectionLength(run.section);
   run.lastBonus=Math.min(checkpointBonus(run.completed),MAX_BANK-run.timeLeft);
   run.timeLeft=Math.min(MAX_BANK,run.timeLeft+run.lastBonus);run.bonusRemaining=2.5;
  }
  stepRaceScore(run.score,run.race,slice,run.completed);
  stepMissions(run.missions,run.race,run.score,slice);
  // Reaching the gate exactly as the clock hits zero still earns the bonus.
  if(run.timeLeft<=1e-8){run.timeLeft=0;run.phase='finished';}
 }
}
export const remainingDistance=(run:CheckpointRun)=>Math.max(0,run.nextDistance-run.race.distance);
export const sectionProgress=(run:CheckpointRun)=>Math.max(0,Math.min(1,(run.race.distance-run.sectionStart)/(run.nextDistance-run.sectionStart)));
