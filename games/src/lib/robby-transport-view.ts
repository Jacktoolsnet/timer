/** Cosmetic only. Physics has already completed the transfer; the controller
 * freezes simulation until departure and arrival have both been shown. */
export const ROBBY_TRANSPORT_SECONDS=.72;
export function robbyTransportPose(seconds:number,reduced=false){
 const time=Number.isFinite(seconds)?Math.max(0,seconds):ROBBY_TRANSPORT_SECONDS;
 const done=reduced||time>=ROBBY_TRANSPORT_SECONDS;
 const departing=time<.30,arriving=time>=.36;
 const progress=done?1:departing?time/.30:arriving?(time-.36)/.36:0;
 const smooth=progress*progress*(3-2*progress);
 return {done,side:done||!departing?'to' as const:'from' as const,
  opacity:done?1:departing?1-smooth:arriving?smooth:0,
  progress,energy:done?0:departing?Math.sin(progress*Math.PI):arriving?Math.sin(progress*Math.PI):0};
}
