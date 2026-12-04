import {createRaceTouchpad} from './race-touchpad.ts';
import {createRaceKeypad} from './race-keypad.ts';
import {defaultDrivingMode,validDrivingMode,DRIVING_MODE_KEY,createGamepadActivity,type DrivingMode} from './driving-mode.ts';
/** Both race modes share presentation, preference, capture and neutral resets. */
export function createRaceDrivingInput(shell:HTMLElement,enabled:()=>boolean,engage:()=>void=()=>{}){
 const coarse=matchMedia('(any-pointer:coarse)');
 let requested:DrivingMode|null=null;try{requested=validDrivingMode(localStorage.getItem(DRIVING_MODE_KEY));}catch{/* In-page selection remains available. */}
 let mode:DrivingMode='keys',touch=false;
 let source:'screen'|'keyboard'|'gamepad'='screen';
 const gamepadActivity=createGamepadActivity();
 function useSource(next:typeof source){if(source!==next){reset();source=next;}shell.dataset.drivingSource=source;}
 const stage=shell.querySelector<HTMLElement>('.race-stage')??shell;
 function screenPointer(event:PointerEvent){if(enabled()&&(event.pointerType==='touch'||event.pointerType==='pen'))useSource('screen');}
 const pad=createRaceTouchpad(shell.querySelector<HTMLElement>('[data-race-touchpad]')!,()=>enabled()&&source==='screen'&&mode==='touchpad',engage);
 const keys=createRaceKeypad(shell.querySelector<HTMLElement>('[data-race-keypad]')!,()=>enabled()&&source==='screen'&&mode==='keys'&&touch,engage);
 const choices=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-driving-mode-choice]'));
 function reset(){pad.reset();keys.reset();}
 function refresh(){
  touch=coarse.matches||navigator.maxTouchPoints>0;
  const next=requested??defaultDrivingMode(innerWidth,innerHeight,touch);if(next!==mode)reset();mode=next;
  shell.dataset.drivingMode=mode;shell.dataset.touchDevice=String(touch);
  for(const button of choices)button.setAttribute('aria-pressed',String(button.dataset.drivingModeChoice===mode));
 }
 function choose(event:Event){const next=validDrivingMode((event.currentTarget as HTMLElement).dataset.drivingModeChoice);if(!next)return;reset();useSource('screen');requested=next;try{localStorage.setItem(DRIVING_MODE_KEY,next);}catch{}refresh();}
 function stored(event:StorageEvent){if(event.key===DRIVING_MODE_KEY||event.key===null){requested=validDrivingMode(event.newValue);reset();refresh();}}
 for(const button of choices)button.addEventListener('click',choose);
 window.addEventListener('resize',refresh);window.addEventListener('storage',stored);coarse.addEventListener('change',refresh);stage.addEventListener('pointerdown',screenPointer,true);useSource('screen');refresh();
 return {reset,keyboard(){useSource('keyboard');},
  gamepad(state:{input:{steer?:number;throttle?:number;braking?:number};pause:boolean;resume:boolean;disconnected:boolean},eligible:boolean){
   const active=gamepadActivity(state.input);
   if(state.disconnected&&source==='gamepad')useSource('screen');
   if(eligible&&(active||state.pause||state.resume))useSource('gamepad');
  },read(){return mode==='touchpad'?pad.read():keys.read();},dispose(){reset();pad.dispose();keys.dispose();for(const button of choices)button.removeEventListener('click',choose);window.removeEventListener('resize',refresh);window.removeEventListener('storage',stored);coarse.removeEventListener('change',refresh);stage.removeEventListener('pointerdown',screenPointer,true);}};
}
