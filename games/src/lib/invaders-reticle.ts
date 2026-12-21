import type {ClassicRun} from './classic-invaders-engine.ts';
/** Read-only telemetry: cooldown, respawn and the existing three-shot limit.
 * This sight neither locks onto enemies nor changes aiming/gameplay. */
export function invadersReticleState(run:Pick<ClassicRun,'cooldown'|'respawn'|'bolts'>){
 const active=run.bolts.filter(b=>b.friendly).length,available=Math.max(0,3-active);
 const charge=Math.max(0,Math.min(1,1-run.cooldown/.22));
 const state=run.respawn>0?'respawn':available===0?'blocked':charge<1?'cycling':'ready';
 return {charge,available,state};
}
