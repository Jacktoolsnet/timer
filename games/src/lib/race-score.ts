import {CAR_GAP,CAR_WIDTH,type Race} from './race-engine.ts';
export const COMBO_WINDOW=6,NEAR_GAP=1.4,NEAR_SPEED=120/3.6;
type Encounter={closest:number;clean:boolean;fast:boolean;awarded:boolean;relative:number};
/** Run-local only. Nine reusable encounter records; no storage, network or clock timers. */
export function createRaceScore(){return {points:0,cleanOvertakes:0,bestStreak:0,streak:0,multiplier:1,bestCombo:1,comboRemaining:0,nearMisses:0,maxSpeed:0,lastDistance:0,lastOvertakes:0,lastCheckpoint:0,remainder:0,encounters:new Map<number,Encounter>()};}
export type RaceScore=ReturnType<typeof createRaceScore>;
export function stepRaceScore(score:RaceScore,race:Race,dt:number,completed:number){
 if(!Number.isFinite(dt)||dt<=0)return;
 score.maxSpeed=Math.max(score.maxSpeed,race.speed*3.6);
 score.remainder+=Math.max(0,race.distance-score.lastDistance);score.lastDistance=Math.max(score.lastDistance,race.distance);
 const metres=Math.floor(score.remainder/10);score.points+=metres;score.remainder-=metres*10;
 score.comboRemaining=Math.max(0,score.comboRemaining-dt);
 const contact=!!race.rail||!!race.feedback||race.traffic.some(car=>car.contact);
 if(contact||score.comboRemaining===0){score.streak=0;score.multiplier=1;score.comboRemaining=0;}
 let near=0;
 const ids=new Set(race.traffic.map(car=>car.id));
 for(const id of score.encounters.keys())if(!ids.has(id))score.encounters.delete(id);
 for(const car of race.traffic){
  const relative=car.distance-race.distance;
  let encounter=score.encounters.get(car.id);
  if(!encounter||(!car.passed&&(encounter.awarded||relative>30))){
   encounter={closest:Infinity,clean:true,fast:false,awarded:false,relative};score.encounters.set(car.id,encounter);
  }
  if(contact||car.contact)encounter.clean=false;
  if(Math.abs(relative)<CAR_GAP+1.5&&!encounter.awarded){
   const gap=Math.abs(car.offset-race.offset)-CAR_WIDTH;
   if(gap<-.02)encounter.clean=false;
   if(gap>=-.02)encounter.closest=Math.min(encounter.closest,Math.max(0,gap));
   if(race.speed>=NEAR_SPEED&&encounter.relative-relative>dt*2)encounter.fast=true;
  }
  if(car.passed&&!encounter.awarded){
   encounter.awarded=true;
   if(!contact&&encounter.clean&&encounter.fast&&encounter.closest<=NEAR_GAP)near++;
  }
  encounter.relative=relative;
 }
 const passed=Math.max(0,race.overtakes-score.lastOvertakes);score.lastOvertakes=race.overtakes;
 // Overtake counter is authoritative: a recycled or already-passed car cannot mint points.
 near=Math.min(near,passed);score.nearMisses+=near;
 for(let i=0;i<passed;i++){
  if(!contact){score.cleanOvertakes++;score.streak++;score.bestStreak=Math.max(score.bestStreak,score.streak);score.multiplier=Math.min(5,score.streak);score.bestCombo=Math.max(score.bestCombo,score.multiplier);score.comboRemaining=COMBO_WINDOW;}
  score.points+=(100+(i<near?200:0))*score.multiplier;
 }
 const gates=Math.max(0,completed-score.lastCheckpoint);score.points+=gates*500;score.lastCheckpoint=completed;
}
