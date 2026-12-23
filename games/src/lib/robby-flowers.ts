/** Optional bonus layer: never changes terrain, collision, hearts or exit rules. */
export type RobbyFlower={id:number;x:number;y:number;opensAt:number;kind?:'flower'|'mushroom'|'seed'|'gold';group?:number;revealedAt?:number;collectedAt?:number;points?:number;removedAt?:number};
export const ROBBY_FLOWER_BUD_TICKS=28;
export const ROBBY_FLOWER_BLOOM_TICKS=140;
export const ROBBY_FLOWER_WILT_TICKS=56;
export const ROBBY_SEED_GROW_TICKS=56;
export const ROBBY_FLOWER_GROUP_POINTS=200;
export function robbyFlowerState(f:RobbyFlower,tick:number){
 const age=tick-f.opensAt,gold=f.kind==='gold',mushroom=f.kind==='mushroom';
 const hidden=(f.kind==='seed'||mushroom)&&f.revealedAt===undefined;
 const bloomTicks=gold?420:mushroom?280:ROBBY_FLOWER_BLOOM_TICKS;
 const phase=f.collectedAt!==undefined?'collected':f.removedAt!==undefined?'removed':hidden?'hidden':age<0?(f.kind==='seed'?'sprout':'bud'):age<bloomTicks?'bloom':age<bloomTicks+ROBBY_FLOWER_WILT_TICKS?'wilt':'gone';
 const full=gold?300:mushroom?150:100,small=gold?75:25;
 return {phase,points:phase==='bloom'?full:phase==='bud'||phase==='wilt'?small:0,
  progress:phase==='bud'||phase==='sprout'?Math.max(0,Math.min(1,(tick-(f.revealedAt??0))/Math.max(1,f.opensAt-(f.revealedAt??0)))):phase==='bloom'?age/bloomTicks:phase==='wilt'?(age-bloomTicks)/ROBBY_FLOWER_WILT_TICKS:1};
}
