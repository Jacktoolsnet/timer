/** Presentation only: fade the 3D workshop, never the surrounding illustrated frame.
 * Reduced motion keeps a brief dissolve without movement, zoom or flashing. */
export function robbyLevelFade(seconds:number,phase:'out'|'in',reduced=false){
 const duration=reduced?.16:phase==='out'?.32:.8;
 const progress=Number.isFinite(seconds)?Math.min(1,Math.max(0,seconds/duration)):0;
 const eased=progress*progress*(3-2*progress);
 return {opacity:phase==='out'?1-eased:eased,done:progress===1};
}
