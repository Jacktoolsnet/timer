import {NORMAL_TOP_SPEED,ABSOLUTE_TOP_SPEED} from './race-damage.ts';
/** Shared player/AI boost envelope; every pad samples the actual entry speed once. */
export const BOOST_MULTIPLIER=1.3,BOOST_HOLD=2.2,BOOST_FADE_SECONDS=2;
export type BoostState={
 boostPhase:'idle'|'accelerating'|'holding'|'fading';
 boostTime:number;boostBase:number;boostTarget:number;
};
export const boostState=():BoostState=>({boostPhase:'idle',boostTime:0,boostBase:0,boostTarget:0});
export function activateBoost(state:BoostState,speed:number,limit=ABSOLUTE_TOP_SPEED,normalLimit=NORMAL_TOP_SPEED){
 speed=Math.max(0,Math.min(ABSOLUTE_TOP_SPEED,speed));
 state.boostBase=Math.min(speed,normalLimit);state.boostTarget=Math.min(ABSOLUTE_TOP_SPEED,limit,speed*BOOST_MULTIPLIER);
 state.boostPhase='accelerating';state.boostTime=0;
}
export function advanceBoost(state:BoostState,speed:number,dt:number){
 if(state.boostPhase==='accelerating'){
  speed=Math.min(state.boostTarget,speed+48*dt);
  if(speed>=state.boostTarget){state.boostPhase='holding';state.boostTime=BOOST_HOLD;}
 }else if(state.boostPhase==='holding'){
  speed=state.boostTarget;state.boostTime=Math.max(0,state.boostTime-dt);
  if(state.boostTime<=1e-8){state.boostTime=0;state.boostPhase='fading';}
 }else if(state.boostPhase==='fading'){
  speed=Math.max(state.boostBase,speed-(state.boostTarget-state.boostBase)/BOOST_FADE_SECONDS*dt);
  if(speed<=state.boostBase){state.boostPhase='idle';state.boostTime=0;}
 }
 return Math.max(0,Math.min(ABSOLUTE_TOP_SPEED,speed));
}
export function cancelBoost(state:BoostState){state.boostPhase='idle';state.boostTime=0;}
