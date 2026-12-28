import {robbyHeartRows} from './robby-heart-levels.ts';
import {robbyChainRows} from './robby-chain-levels.ts';
import {robbyGardenRows} from './robby-garden-levels.ts';
import {robbySpatialRows} from './robby-spatial-levels.ts';
import {robbyRhythmRows} from './robby-rhythm-levels.ts';
import {robbyBalanceRows} from './robby-balance-levels.ts';
import {robbyNetworkRows} from './robby-network-levels.ts';
/** Authored workshop puzzles. All ten chapters use dedicated authored modules. */
export const ROBBY_LEVEL_COUNT=100;
export const ROBBY_CAMPAIGN_TARGET=100;
export const ROBBY_CHAPTER_SIZE=10;
export function robbyExpansionRows(level:number):string[]{
 if(!Number.isInteger(level)||level<30||level>=ROBBY_LEVEL_COUNT)throw new Error('Unknown level');
 if(level<40)return robbyNetworkRows(level);
 if(level<50)return robbyBalanceRows(level);
 if(level<60)return robbySpatialRows(level);
 if(level<70)return robbyRhythmRows(level);
 if(level<80)return robbyGardenRows(level);
 if(level<90)return robbyChainRows(level);
 return robbyHeartRows(level);
}
