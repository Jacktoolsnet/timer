import {emptyControls,type Controls} from './race-engine.ts';
export type PadLike=Pick<Gamepad,'index'|'connected'|'mapping'|'axes'|'buttons'>;
const clamp=(value:number,min:number,max:number)=>Number.isFinite(value)?Math.max(min,Math.min(max,value)):0;
export function stick(value:number){const v=clamp(value,-1,1),dead=.14;return Math.abs(v)<=dead?0:Math.sign(v)*(Math.abs(v)-dead)/(1-dead);}
const button=(pad:PadLike,index:number)=>clamp(pad.buttons[index]?.value??(pad.buttons[index]?.pressed?1:0),0,1);
export function gamepadControls(pad:PadLike):Controls{
 const steer=stick(pad.axes[0]??0)||(button(pad,15)-button(pad,14));
 const throttle=button(pad,7)>.04?button(pad,7):0,braking=button(pad,6)>.04?button(pad,6):0;
 return {...emptyControls(),steer,throttle,braking,left:steer<0,right:steer>0,gas:throttle>0,brake:braking>0};
}
/** Standard-mapped pads only; unsupported layouts never silently drive the car. */
export function createGamepadReader(){
 let index:number|null=null,previousPause=false,previousResume=false,armed=false;
 return {poll(pads:readonly (PadLike|null)[]){
  const pad=pads.find(p=>p?.connected&&p.mapping==='standard'&&p.index===index)??pads.find(p=>p?.connected&&p.mapping==='standard');
  if(!pad){const disconnected=index!==null;index=null;armed=false;previousPause=previousResume=false;return {connected:false,disconnected,pause:false,resume:false,input:emptyControls()};}
  const changed=index!==pad.index,switched=index!==null&&changed;index=pad.index;
  const pause=button(pad,9)>.5,resume=button(pad,0)>.5;
  // Held buttons on connection cannot start/resume a run. Release all driving inputs first.
  const input=gamepadControls(pad);
  if(changed)armed=false;
  const ready=armed;
  if(!pause&&!resume&&!input.gas&&!input.brake&&!input.left&&!input.right)armed=true;
  const result={connected:true,disconnected:switched,pause:ready&&pause&&!previousPause,resume:ready&&resume&&!previousResume,input:ready?input:emptyControls()};
  previousPause=pause;previousResume=resume;return result;
 }};
}
/** Digital keyboard/touch takes precedence only on axes it actually controls. */
export function mergeDriving(digital:Controls,analog:Controls):Controls{
 return {...digital,steer:digital.left||digital.right?Number(digital.right)-Number(digital.left):analog.steer??0,
  throttle:digital.gas?1:analog.throttle??0,braking:digital.brake?1:analog.braking??0,
  gas:digital.gas||analog.gas,brake:digital.brake||analog.brake,left:digital.left||analog.left,right:digital.right||analog.right};
}
