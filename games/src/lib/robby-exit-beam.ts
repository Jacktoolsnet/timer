/** Exit portals absorb the robot into a green/gold iris, unlike the vertical
 * cyan/purple transporter scan. Presentation only: scores and physics are frozen. */
export const ROBBY_EXIT_BEAM_SECONDS=.88;
export const ROBBY_EXIT_BEAM_REDUCED_SECONDS=.16;
export function robbyExitBeamPose(seconds:number,reduced=false){
 const duration=reduced?ROBBY_EXIT_BEAM_REDUCED_SECONDS:ROBBY_EXIT_BEAM_SECONDS;
 const progress=Number.isFinite(seconds)?Math.min(1,Math.max(0,seconds/duration)):0;
 const eased=progress*progress*(3-2*progress),done=progress===1;
 return {done,progress,opacity:1-eased,
  scale:reduced?1:1-eased*.9,depth:reduced||progress===0?0:-eased*.65,
  turn:reduced?0:eased*.22,energy:reduced||done?0:Math.sin(progress*Math.PI),
  radius:.5*(1-eased*.78)};
}
