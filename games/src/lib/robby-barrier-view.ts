/** Visual only: blinking follows simulation time, never changes collision rules.
 * One gentle pulse per second; reduced motion uses steady signal lamps. */
export function robbyBarrierAppearance(phase:'closed'|'open'|'warning'|'held',seconds:number,reduced=false){
 const caution=phase==='warning'||phase==='held';
 return {color:caution?'#ff9b24':phase==='open'?'#20ed79':'#ff3049',
  brightness:reduced?1:.28+.72*(.5+.5*Math.cos(seconds*Math.PI*2)),
  lasers:phase==='closed'};
}
