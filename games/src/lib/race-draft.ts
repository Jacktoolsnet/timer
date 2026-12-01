import {speedLimit,type DamageState} from './race-damage.ts';
import type {Race} from './race-engine.ts';
export const DRAFT_TOP_SPEED=385/3.6,DRAFT_CHARGE_SECONDS=2.5,DRAFT_WAKE_GAIN=.04,DRAFT_PASS_GAIN=.08;
export const createDraft=()=>({charge:0,inCone:false,followed:null as number|null,exitWindow:0,remaining:0,base:0,target:0,count:0});
export type Draft=ReturnType<typeof createDraft>;
export type DraftCar=DamageState&{id?:number;distance:number;offset:number;speed:number;reversing?:boolean;contact?:boolean};
export function cancelDraft(d:Draft){d.charge=0;d.inCone=false;d.followed=null;d.exitWindow=0;d.remaining=0;}
const gapTo=(a:DraftCar,b:DraftCar,length?:number)=>{const s=b.distance-a.distance;return length?((s+length/2)%length+length)%length-length/2:s;};
/** Shared aerodynamic envelope. Only forward cars on the same road corridor
 * qualify; course-distance wrapping cannot confuse adjacent oval/circuit legs.
 * Charge belongs to one leader: switching cars cannot farm a full-strength wake. */
export function prepareDraft(car:DraftCar,d:Draft,others:readonly DraftCar[],dt:number,throttle:number,braking:number,blocked=false,length?:number){
 if(blocked||car.reversing||braking>0||throttle<=.25||car.speed<=100/3.6){cancelDraft(d);return;}
 if(d.remaining>0){d.remaining=Math.max(0,d.remaining-dt);d.inCone=false;return;}
 const eligible=others.filter(other=>other!==car&&other.id!==car.id)
  .map(other=>({other,gap:gapTo(car,other,length)}));
 const nearest=eligible.filter(n=>n.gap>0&&Math.abs(n.other.offset-car.offset)<1.6).sort((a,b)=>a.gap-b.gap||a.other.id!-b.other.id!)[0];
 const leader=nearest&&nearest.gap>=12&&nearest.gap<=65&&!nearest.other.reversing&&!nearest.other.contact&&nearest.other.speed>100/3.6?nearest:undefined;
 const previous=eligible.find(n=>n.other.id===d.followed&&!n.other.reversing&&!n.other.contact&&n.other.speed>100/3.6);
 const sideExit=previous&&Math.abs(previous.other.offset-car.offset)>=2.6&&previous.gap>8&&previous.gap<90;
 if(leader){
  if(d.followed!==null&&d.followed!==leader.other.id)d.charge=0;
  d.followed=leader.other.id!;d.exitWindow=1.25;d.charge=Math.min(1,d.charge+dt/DRAFT_CHARGE_SECONDS);
 }else{
  d.exitWindow=Math.max(0,d.exitWindow-dt);
  if(sideExit&&d.exitWindow>0&&d.charge>=.99){
   d.remaining=2.6;d.base=speedLimit(car);d.target=Math.min(speedLimit(car,DRAFT_TOP_SPEED),d.base*(1+DRAFT_PASS_GAIN));d.charge=0;d.exitWindow=0;d.count++;
  }else if(!d.exitWindow)d.charge=Math.max(0,d.charge-dt*.65);
 }
 d.inCone=!!leader;
}
export const draftGain=(d?:Draft)=>!d?0:d.remaining>0?DRAFT_PASS_GAIN*Math.min(1,d.remaining/1.2):d.inCone?DRAFT_WAKE_GAIN*d.charge:0;
export function draftLimit(car:DamageState&{speed?:number},d?:Draft){
 const normal=speedLimit(car);
 if(!d)return normal;
 const extra=draftGain(d);
 return Math.min(speedLimit(car,DRAFT_TOP_SPEED),normal*(1+extra));
}
export const draftAcceleration=(d?:Draft)=>!d?0:d.remaining>0?6*Math.min(1,d.remaining/1.2):d.inCone?6*d.charge:0;
/** Endless player adapter. Assistance is acceleration, never an instantaneous
 * speed assignment; braking and contact cannot revive an earlier target. */
export function stepDraft(race:Race,dt:number,throttle:number,braking:number){
 prepareDraft(race, race.draft,race.traffic,dt,throttle,braking,race.boostPhase!=='idle'||!!race.rail||!!race.feedback);
 const acceleration=draftAcceleration(race.draft);
 if(acceleration>0){
  const limit=draftLimit(race,race.draft);
  race.speed=Math.min(Math.max(race.speed,limit),race.speed+acceleration*dt);
 }
}
