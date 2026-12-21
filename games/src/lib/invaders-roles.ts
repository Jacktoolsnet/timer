/** Shared role rules for simulation, cockpit and tactical map. No extra speed
 * multipliers: every caste obeys the same readable formation rhythm. */
export type InvaderRole='scout'|'gunner'|'armored';
export const GUNNER_CHARGE_SECONDS=.85;
export const HEAVY_BOLT_SPEED=6.5;
export function invaderRole(alien:{row:number},wave:number):InvaderRole{
 if(wave>=3&&alien.row===0)return 'armored';
 if(wave>=2&&alien.row===1)return 'gunner';
 return 'scout';
}
export function invaderModelIndex(alien:{row:number;commander?:boolean},wave:number){
 if(alien.commander)return 5;
 const role=invaderRole(alien,wave);
 return role==='armored'?0:role==='gunner'?2:alien.row%2?3:1;
}
export function invaderCharge(alien:{charge?:number}){
 return alien.charge&&alien.charge>0?Math.max(.05,Math.min(1,1-alien.charge/GUNNER_CHARGE_SECONDS)):0;
}
