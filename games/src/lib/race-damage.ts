/** Mechanical wear is local to one run. No visual damage or persistent storage.
 * Measure impact speed along the contact normal, not total road speed: a light
 * sideswipe at 350 km/h must not count as a head-on crash at 350 km/h. */
export type DamageState={damage?:number};
export const NORMAL_TOP_SPEED=350/3.6,ABSOLUTE_TOP_SPEED=400/3.6,MAX_DAMAGE=.7;
export const damageFraction=(state:DamageState)=>Math.max(0,Math.min(MAX_DAMAGE,Number.isFinite(state.damage)?state.damage!:0));
export const speedLimit=(state:DamageState,base=NORMAL_TOP_SPEED)=>base*(1-damageFraction(state));
function wear(state:DamageState,loss:number){
 state.damage=Math.min(MAX_DAMAGE,1-(1-damageFraction(state))*(1-loss));
}
export function crashDamage(state:DamageState,closingSpeed:number){
 if(!Number.isFinite(closingSpeed)||closingSpeed<=.5)return;
 const severity=Math.min(1,closingSpeed/NORMAL_TOP_SPEED);
 wear(state,.2*Math.pow(severity,1.35));
}
/** Integrate sustained guardrail grinding in simulation time, independently of
 * the camera/audio effect cooldown. Resting against a rail does not cause wear. */
export function scrapeDamage(state:DamageState,speed:number,dt:number){
 if(speed<=.1||dt<=0)return;
 const rate=.035*Math.min(1,Math.abs(speed)/NORMAL_TOP_SPEED);
 wear(state,1-Math.exp(-rate*dt));
}
