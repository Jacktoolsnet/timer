import {speedLimit} from './race-damage.ts';
import type {Race} from './race-engine.ts';
export const createDraft=()=>({charge:0,inCone:false,followed:null as number|null,exitWindow:0,remaining:0,base:0,target:0,count:0});
export type Draft=ReturnType<typeof createDraft>;
export function cancelDraft(d:Draft){d.charge=0;d.inCone=false;d.followed=null;d.exitWindow=0;d.remaining=0;}
export function stepDraft(race:Race,dt:number,throttle:number,braking:number){
 const d=race.draft;
 if(braking>0||race.boostPhase!=='idle'||race.rail||race.feedback){cancelDraft(d);return;}
 if(d.remaining>0){
  if(throttle<.25){cancelDraft(d);return;}
  d.remaining=Math.max(0,d.remaining-dt);const gain=d.remaining>1.2?1:d.remaining/1.2;
  race.speed=d.base+(d.target-d.base)*gain;return;
 }
 const leader=race.speed>100/3.6?race.traffic.find(car=>{const gap=car.distance-race.distance;return gap>=12&&gap<=65&&Math.abs(car.offset-race.offset)<1.6&&!car.contact;}):undefined;
 const cone=!!leader,previous=race.traffic.find(car=>car.id===d.followed);
 const sideExit=previous&&Math.abs(previous.offset-race.offset)>=2.6&&previous.distance-race.distance>8&&previous.distance-race.distance<90;
 if(cone&&throttle>.25){d.followed=leader!.id;d.exitWindow=1.25;d.charge=Math.min(1,d.charge+dt/2.5);}
 else{
  d.exitWindow=Math.max(0,d.exitWindow-dt);
  // A short grace window allows a gradual lane change, not a one-frame sideways jump.
  if(sideExit&&d.exitWindow>0&&d.charge>=.99&&throttle>.25){d.remaining=2.6;d.base=Math.min(speedLimit(race),race.speed);d.target=Math.min(speedLimit(race,385/3.6),d.base*1.08);d.charge=0;d.exitWindow=0;d.count++;race.speed=d.target;}
  else if(!d.exitWindow||throttle<=.25)d.charge=Math.max(0,d.charge-dt*.65);
 }
 d.inCone=cone;
}
