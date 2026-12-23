import type {Direction} from './robby-engine';
export type MowerExit={direction:Direction;moss:boolean};
/** Saved simulation RNG: no wall clock/Math.random, so pause/snapshots/restarts
 * reproduce decisions. Turns consume a full slow action: the arrow warns first. */
export function robbyMowerNavigation(direction:Direction,exits:MowerExit[],seed:number,actions=0){
 let rng=seed>>>0||0x6d2b79f5;
 const random=()=>{rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296;};
 const forward=exits.some(e=>e.direction===direction),roll=random();
 // A short straight run makes the introductory stone-drop puzzle readable.
 // Afterwards choose a new heading roughly once every three free actions.
 if(forward&&(actions<4||roll>=.34))return {direction,rng:rng>>>0};
 const alternatives=exits.filter(e=>e.direction!==direction),fresh=alternatives.filter(e=>e.moss);
 const choices=fresh.length&&random()<.8?fresh:alternatives;
 const next=choices.length?choices[Math.floor(random()*choices.length)].direction:
  ({up:'right',right:'down',down:'left',left:'up'} as const)[direction];
 return {direction:next,rng:rng>>>0};
}
