/** Optional bonus layer: never changes terrain, collision, hearts or exit rules. */
export type RobbyFlower={id:number;x:number;y:number;opensAt:number;collectedAt?:number;points?:number;removedAt?:number};
export const ROBBY_FLOWER_BUD_TICKS=28;
export const ROBBY_FLOWER_BLOOM_TICKS=140;
export const ROBBY_FLOWER_WILT_TICKS=56;
export function robbyFlowerState(f:RobbyFlower,tick:number){
 const age=tick-f.opensAt;
 const phase=f.collectedAt!==undefined?'collected':f.removedAt!==undefined?'removed':age<0?'bud':age<ROBBY_FLOWER_BLOOM_TICKS?'bloom':age<ROBBY_FLOWER_BLOOM_TICKS+ROBBY_FLOWER_WILT_TICKS?'wilt':'gone';
 return {phase,points:phase==='bloom'?100:phase==='bud'||phase==='wilt'?25:0,
  progress:phase==='bud'?Math.max(0,Math.min(1,tick/Math.max(1,f.opensAt))):phase==='bloom'?age/ROBBY_FLOWER_BLOOM_TICKS:phase==='wilt'?(age-ROBBY_FLOWER_BLOOM_TICKS)/ROBBY_FLOWER_WILT_TICKS:1};
}
