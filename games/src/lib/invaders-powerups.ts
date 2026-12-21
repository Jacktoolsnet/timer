import type {ClassicRun} from './classic-invaders-engine.ts';
export type PowerKind='double'|'shield'|'repair';
export type PowerPickup={id:number;kind:PowerKind;x:number;z:number};
export const DOUBLE_SECONDS=8,POWER_SPEED=7.5;
export const POWER_COLORS={double:'#ffcb63',shield:'#68cfff',repair:'#70efb0'} as const;
export const POWER_ICONS={double:'M8 19V5m-3 4 3-4 3 4m5 10V5m-3 4 3-4 3 4',shield:'m12 3 7 3v6c0 4-7 9-7 9s-7-5-7-9V6Z',repair:'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6Z'} as const;
// Separate random stream: supply drops must never change formation or firing RNG.
export function powerRandom(s:ClassicRun){s.powerSeed=(Math.imul(s.powerSeed,1664525)+1013904223)>>>0;return s.powerSeed/4294967296;}
export function choosePower(s:ClassicRun):PowerKind{
 const useful:PowerKind[]=[];if(s.doubleTime<=0)useful.push('double');if(!s.powerShield)useful.push('shield');if(s.lives<3)useful.push('repair');
 return useful.length?useful[Math.floor(powerRandom(s)*useful.length)]:'double';
}
export function collectPower(s:ClassicRun,kind:PowerKind){
 if(kind==='double')s.doubleTime=DOUBLE_SECONDS;
 if(kind==='shield')s.powerShield=true;
 if(kind==='repair'&&s.lives<3){s.lives++;s.repairs++;}
 s.powerCollected++;s.lastPower=kind;s.powerNotice=2.4;
}
