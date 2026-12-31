import {GAME_EXIT_REQUEST,gameExitOpen} from './game-viewport';

type AudioControl=HTMLInputElement|HTMLButtonElement;
/** Uses the game’s channel controls directly, or synchronizes a second view. Never a second audio engine.
 * Resuming is delegated to the game's normal three-second countdown path. */
export function connectGameAudioSettings(shell:HTMLElement,session:{
 controls:{sound:AudioControl;music:AudioControl};
 canOpen:()=>boolean;isRunning:()=>boolean;pause:()=>void;resume:()=>void;
}){
 const trigger=shell.querySelector<HTMLButtonElement>('[data-game-settings-open]')!;
 const dialog=shell.querySelector<HTMLDialogElement>('#game-audio-settings')!;
 const title=dialog.querySelector<HTMLElement>('h2')!;
 const inputs=Array.from(dialog.querySelectorAll<HTMLInputElement>('[data-game-audio]'));
 let origin:{resume:boolean;focus:HTMLElement|null}|null=null;
 const selected=(source:AudioControl)=>source instanceof HTMLInputElement?source.checked:source.getAttribute('aria-pressed')==='true';
 function sync(){for(const input of inputs){const source=session.controls[input.dataset.gameAudio as 'sound'|'music'];input.checked=selected(source);input.disabled=source.disabled;}}
 function invalidateResume(){if(origin)origin.resume=false;}
 function dismiss(){origin=null;if(dialog.open)dialog.close();trigger.setAttribute('aria-expanded','false');}
 function open(){
  if(dialog.open||!session.canOpen()||document.hidden||gameExitOpen()||document.querySelector('dialog[open]'))return;
  const resume=session.isRunning(),focus=document.activeElement instanceof HTMLElement?document.activeElement:null;
  if(resume)session.pause();
  origin={resume,focus};sync();dialog.showModal();trigger.setAttribute('aria-expanded','true');title.focus({preventScroll:true});
 }
 trigger.addEventListener('click',open);
 dialog.querySelectorAll<HTMLButtonElement>('[data-game-settings-close]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
 dialog.addEventListener('close',()=>{
  const previous=origin;origin=null;trigger.setAttribute('aria-expanded','false');
  if(!previous)return;
  if(previous.resume&&session.canOpen()&&!document.hidden&&document.hasFocus()&&!gameExitOpen()&&!document.querySelector('dialog[open]'))session.resume();
  else if(previous.focus?.isConnected&&!document.querySelector('dialog[open]'))previous.focus.focus({preventScroll:true});
 });
 // No pause/restart/driving shortcut may escape the modal. Keep Tab inside it,
 // including the initially focused, non-tabbable heading. Escape closes natively.
 dialog.addEventListener('keydown',event=>{
  event.stopPropagation();if(event.key!=='Tab')return;
  const controls=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),summary,a[href],select:not(:disabled),textarea:not(:disabled)')).filter(el=>el.getClientRects().length);
  const first=controls[0],last=controls.at(-1);if(!first||!last)return;
  if(event.shiftKey&&(document.activeElement===first||document.activeElement===title)){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 });
 for(const input of inputs)input.addEventListener('change',()=>{
  const source=session.controls[input.dataset.gameAudio as 'sound'|'music'];
  if(selected(source)!==input.checked&&!source.disabled)source.click();sync();
 });
 const observer=new MutationObserver(sync);
 // Another programmatically opened dialog must not inherit the audio modal’s
 // resume intent. Game information and exit dialogs remain independent.
 const modalObserver=new MutationObserver(()=>{
  if(dialog.open&&Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).some(other=>other!==dialog))dismiss();
 });
 modalObserver.observe(shell,{subtree:true,attributes:true,attributeFilter:['open']});
 for(const source of Object.values(session.controls)){
  source.addEventListener('change',sync);observer.observe(source,{attributes:true,attributeFilter:['aria-pressed','disabled']});
 }
 window.addEventListener('blur',invalidateResume);
 const visibility=()=>{if(document.hidden)invalidateResume();};
 document.addEventListener('visibilitychange',visibility);
 shell.addEventListener(GAME_EXIT_REQUEST,dismiss);
 window.addEventListener('pagehide',()=>{
  dismiss();observer.disconnect();modalObserver.disconnect();window.removeEventListener('blur',invalidateResume);document.removeEventListener('visibilitychange',visibility);
  shell.removeEventListener(GAME_EXIT_REQUEST,dismiss);for(const source of Object.values(session.controls))source.removeEventListener('change',sync);
 },{once:true});
 trigger.disabled=false;sync();
 return {get open(){return dialog.open;},dismiss};
}
