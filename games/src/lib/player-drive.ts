import type {Controls} from './race-engine.ts';
export const PLAYER_REVERSE_SPEED=30/3.6,REVERSE_DELAY=.35;
export type PlayerGear={reversing?:boolean;reverseWait?:number};
/** Brake to a complete stop, then deliberately keep holding to select reverse.
 * Pedal-free cruise never propels reverse, and both pedals always mean brake. */
export function playerDrive(state:PlayerGear,speed:number,input:Controls,dt:number){
 const unit=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
 const gas=unit(input.throttle??Number(input.gas)),brake=unit(input.braking??Number(input.brake));
 let throttle=gas,braking=brake;
 if(state.reversing){
  state.reverseWait=0;
  if(gas>0){throttle=0;braking=gas;if(speed<=.01&&brake===0){state.reversing=false;throttle=gas;braking=0;}}
  else {throttle=brake;braking=0;}
 }else{
  state.reverseWait=brake>0&&gas===0&&speed<=.01?(state.reverseWait??0)+dt:0;
  if(state.reverseWait>=REVERSE_DELAY){state.reversing=true;state.reverseWait=0;throttle=brake;braking=0;}
 }
 if(gas>0&&brake>0){throttle=0;braking=brake;}
 return {...input,gas:throttle>0,brake:braking>0,throttle,braking,holdSpeed:!state.reversing&&input.holdSpeed===true,reverse:state.reversing===true};
}
export const speedLabel=(speed:number,reverse=false)=>(reverse?'R ':'')+Math.round(Math.max(0,speed)*3.6);
