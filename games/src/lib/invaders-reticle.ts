import type {ClassicRun} from './classic-invaders-engine.ts';
/** Read-only telemetry: cooldown, respawn and the three-shot limit (three pairs during a double-shot bonus).
 * This sight neither locks onto enemies nor changes aiming/gameplay. */
export function invadersReticleState(run:Pick<ClassicRun,'cooldown'|'respawn'|'bolts'>&Partial<Pick<ClassicRun,'doubleTime'>>){
 const active=run.bolts.filter(b=>b.friendly).length,available=Math.max(0,run.doubleTime&&run.doubleTime>0?Math.floor((6-active)/2):3-active);
 const charge=Math.max(0,Math.min(1,1-run.cooldown/.22));
 const state=run.respawn>0?'respawn':available===0?'blocked':charge<1?'cycling':'ready';
 return {charge,available,state};
}
