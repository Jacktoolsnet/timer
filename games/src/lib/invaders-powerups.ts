import type {ClassicRun} from './classic-invaders-engine.ts';
export const POWER_KINDS=['double','shield','repair','rapid','laser','split'] as const;
export type PowerKind=typeof POWER_KINDS[number];
export type PowerPickup={id:number;kind:PowerKind;x:number;z:number};
export const DOUBLE_SECONDS=8,RAPID_SECONDS=8,LASER_SECONDS=4,SPLIT_SECONDS=8,POWER_SPEED=7.5;
export const POWER_COLORS={double:'#ffcb63',shield:'#68cfff',repair:'#70efb0',rapid:'#ff9663',laser:'#e59aff',split:'#9ce85c'} as const;
export const POWER_ICONS={double:'M8 19V5m-3 4 3-4 3 4m5 10V5m-3 4 3-4 3 4',shield:'m12 3 7 3v6c0 4-7 9-7 9s-7-5-7-9V6Z',repair:'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6Z',rapid:'m13 2-8 12h6l-1 8 9-13h-6Z',laser:'M12 3v18M8 3v4m8-4v4M8 17v4m8-4v4M5 12h3m8 0h3',split:'M12 21v-9M4 5l8 7 8-7M4 10V5h5m6 0h5v5'} as const;
// Separate random stream: supply drops must never change formation or firing RNG.
export function powerRandom(s:ClassicRun){s.powerSeed=(Math.imul(s.powerSeed,1664525)+1013904223)>>>0;return s.powerSeed/4294967296;}
export function choosePower(s:ClassicRun):PowerKind{
 const useful:PowerKind[]=[];if(s.doubleTime<=0)useful.push('double');if(!s.powerShield)useful.push('shield');if(s.lives<3)useful.push('repair');
 if(s.rapidTime<=0)useful.push('rapid');if(s.laserTime<=0)useful.push('laser');if(s.splitTime<=0)useful.push('split');
 if(!useful.length)return 'double';
 // The piercing weapon is deliberately rarer, without increasing drop frequency.
 const weight=(kind:PowerKind)=>kind==='laser'?.35:1;
 let draw=powerRandom(s)*useful.reduce((sum,k)=>sum+weight(k),0);
 for(const kind of useful){draw-=weight(kind);if(draw<0)return kind;}return useful[useful.length-1];
}
export function collectPower(s:ClassicRun,kind:PowerKind){
 if(kind==='double')s.doubleTime=DOUBLE_SECONDS;
 if(kind==='rapid')s.rapidTime=RAPID_SECONDS;
 if(kind==='laser')s.laserTime=LASER_SECONDS;
 if(kind==='split')s.splitTime=SPLIT_SECONDS;
 if(kind==='shield')s.powerShield=true;
 if(kind==='repair'&&s.lives<3){s.lives++;s.repairs++;}
 s.powerCollected++;s.lastPower=kind;s.powerNotice=2.4;
}

/** Laser takes priority; other weapon bonuses keep their independent timers. */
export function firingCooldown(s:{rapidTime?:number;laserTime?:number}){return s.laserTime&&s.laserTime>0?.12:s.rapidTime&&s.rapidTime>0?.08:.22;}
export function timedPower(s:ClassicRun,kind:PowerKind){return kind==='double'?s.doubleTime:kind==='rapid'?s.rapidTime:kind==='laser'?s.laserTime:kind==='split'?s.splitTime:0;}
