/** Presentation only: a soft cartoon squash, never an extra simulation step. */
export const ROBBY_IMPACT_SECONDS=1.3;
export function robbyImpactPose(seconds:number,reduced=false,direction: -1|0|1=0){
 const t=reduced?ROBBY_IMPACT_SECONDS:Math.max(0,seconds);
 const drop=Math.min(1,t/.3),crush=Math.min(1,Math.max(0,(t-.15)/.22));
 const shake=Math.max(0,1-Math.abs(t-.34)/.2);
 return {
  drop:1-(1-drop)**2,scaleX:direction?1-crush*.73:1+crush*.2,scaleY:direction?1+crush*.2:1-crush*.73,
  tilt:direction?direction*crush*.12:-crush*.12,shakeX:reduced||shake===0?0:Math.sin(t*95)*shake*.035,
  shakeY:reduced||shake===0?0:Math.cos(t*83)*shake*.02,
  sparks:reduced?0:Math.max(0,Math.min(1,(t-.2)/.6)),
  showSparks:!reduced&&t>.2&&t<.8,
 };
}
