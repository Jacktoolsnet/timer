/** Decorative only: the existing `heart` tile, score and support rules stay stable. */
export const ROBBY_ENERGY_COLOR='#63f3f5';
export const ROBBY_ENERGY_PICKUP_SECONDS=.46;
export function robbyEnergyPose(seconds:number,index:number,reducedMotion=false){
 const wave=reducedMotion?0:Math.sin(seconds*2.2+index*.73);
 return {lift:.53+wave*.018,turn:reducedMotion?0:Math.sin(seconds*1.3+index)*.09,intensity:1.05+wave*.18,halo:.30+wave*.045};
}
/** Bottom → middle → top, with a soft crossfade instead of rapid flashing.
 * Separate battery phases keep the workshop from blinking in unison. */
export const ROBBY_ENERGY_SEGMENT_SECONDS=.65;
export function robbyEnergySegments(seconds:number,index:number,reducedMotion=false){
 if(reducedMotion)return [.7,.7,.7];
 const phase=(((seconds+index*.17)/ROBBY_ENERGY_SEGMENT_SECONDS)%3+3)%3;
 return [0,1,2].map(segment=>{
  const delta=Math.abs(phase-segment),distance=Math.min(delta,3-delta);
  return distance<1?.5+.5*Math.cos(distance*Math.PI):0;
 });
}
export function robbyEnergyMote(progress:number,from:{x:number;y:number},to:{x:number;y:number},seed:number){
 const t=Math.max(0,Math.min(1,progress)),ease=t*t*(3-2*t),arc=Math.sin(t*Math.PI);
 return {x:from.x+(to.x-from.x)*ease+Math.sin(seed*2.4)*arc*.22,y:from.y+(to.y-from.y)*ease+arc*.2,scale:.045*(1-t)};
}
