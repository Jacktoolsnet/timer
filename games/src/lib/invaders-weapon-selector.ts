import type {ClassicRun} from './classic-invaders-engine.ts';
export const WEAPON_SWITCH_SECONDS=.55;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
/** Presentation time follows the simulation, so pauses/countdowns freeze the hinge.
 * Two opposed hinged weapons fold below the cradle, never through the sightline. */
export function createInvadersWeaponSelector(){
 let last:ClassicRun|undefined,lastTime=0,from=0,target=0,at=0,progress=0;
 return (s:ClassicRun,reduced=false)=>{
  const desired=s.doubleTime>0&&s.laserTime<=0?1:0;
  if(last!==s||s.time<lastTime){progress=from=target=desired;at=s.time;}
  else{
   progress=from+(target-from)*smooth((s.time-at)/WEAPON_SWITCH_SECONDS);
   if(desired!==target){from=progress;target=desired;at=s.time;}
  }
  if(reduced){progress=from=target=desired;at=s.time;}
  last=s;lastTime=s.time;
  return {progress,changing:Math.abs(progress-target)>1e-6,
   singleVisible:progress<.5,twinVisible:progress>=.5,
   singleAngle:progress<=0?0:-Math.PI/2*smooth(progress*2),
   twinAngle:progress>=1?0:-Math.PI/2*(1-smooth(progress*2-1)),
   mode:desired?'double':'single'} as const;
 };
}
