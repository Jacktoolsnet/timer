import {ACTIVITY_WRITE_MS,readSupportState,visitActivity,pendingSupportMilestone,type SupportState} from './support-reminder-state.ts';
import {supportReminderCopy} from './support-reminder-copy.ts';

const host=document.querySelector<HTMLElement>('[data-support-reminder]');
if(host&&!/\/(admin|login|register|auth)(\/|$)/.test(location.pathname))connectReminder(host);

function connectReminder(host:HTMLElement){
 const project=host.dataset.project!,key=`jacktools.${project}.support-reminder.v1`,consent=`jacktools.${project}.storage-consent.v1`,leaseKey=key+'.lease';
 const dialog=host.querySelector<HTMLDialogElement>('dialog')!,copy=supportReminderCopy[document.documentElement.lang as keyof typeof supportReminderCopy]??supportReminderCopy.en;
 let failed=false,optedOut=false,working=false,touching=false,lastWrite=0,lastInteraction=performance.now(),displayedVisit='',disposed=false;
 let gameBlock:HTMLElement|null=null,previousPreference:SupportState|null=null;
 host.hidden=false;
 const allowed=()=>{try{return !failed&&localStorage.getItem(consent)==='yes';}catch{failed=true;return false;}};
 const visible=(node:Element|null):node is HTMLElement=>Boolean(node&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden');
 const otherDialog=()=>Array.from(document.querySelectorAll('dialog[open],[aria-modal=true]:not([hidden])')).some(node=>node!==dialog&&visible(node));
 function restoreGame(){
  if(!gameBlock)return;
  gameBlock.querySelector('strong')!.textContent=gameBlock.dataset.supportDefaultTitle!;
  gameBlock.querySelector('p')!.textContent=gameBlock.dataset.supportDefaultBody!;
  gameBlock.querySelector<HTMLElement>('[data-support-choice]')!.hidden=true;
  gameBlock.setAttribute('aria-label',gameBlock.dataset.supportDefaultTitle!);delete gameBlock.dataset.supportMilestone;gameBlock=null;
 }
 function hide(){if(dialog.open)dialog.close();restoreGame();}
 function fail(){failed=true;hide();}
 function write(state:SupportState){
  if(!allowed())throw Error('Storage permission changed');
  const raw=JSON.stringify(state);localStorage.setItem(key,raw);
  if(localStorage.getItem(key)!==raw)throw Error('Storage write was not retained');
 }
 /** Web Locks serialize read/modify/write across tabs. The short lease is a
  * best-effort fallback; a lost/contended lease defers, never forces a dialog. */
 async function exclusive(task:()=>void|Promise<void>){
  if(!allowed()||disposed)return;
  try{
   if(navigator.locks){await navigator.locks.request(key,async()=>{if(allowed()&&!disposed)await task();});return;}
   const owner=Date.now()+':'+Math.random();let owned=false;
   try{
    for(let i=0;i<4;i++){
     if(!allowed()||disposed)return;
     let lease;try{lease=JSON.parse(localStorage.getItem(leaseKey)||'null');}catch{/* Replace an invalid lease. */}
     if(lease&&Number.isFinite(lease.expires)&&lease.expires>Date.now()&&lease.expires<Date.now()+30000){await new Promise(r=>setTimeout(r,120));continue;}
     localStorage.setItem(leaseKey,JSON.stringify({owner,expires:Date.now()+10000}));
     await new Promise(r=>setTimeout(r,80));
     owned=JSON.parse(localStorage.getItem(leaseKey)||'null')?.owner===owner;
     if(owned&&allowed()&&!disposed){await task();return;}
    }
   }finally{
    if(owned&&JSON.parse(localStorage.getItem(leaseKey)||'null')?.owner===owner)localStorage.removeItem(leaseKey);
   }
  }catch{fail();}
 }
 async function activity(force=false){
  if(disposed||document.hidden||optedOut||touching||!allowed()||(!force&&Date.now()-lastWrite<ACTIVITY_WRITE_MS))return;
  touching=true;
  try{await exclusive(()=>{
   const state=readSupportState(localStorage.getItem(key),Date.now());optedOut=state.disabled;
   if(!optedOut){write(visitActivity(state,Date.now()));lastWrite=Date.now();}
  });}finally{touching=false;}
 }
 function busy(){
  if(document.documentElement.hasAttribute('data-support-busy')||document.fullscreenElement||document.body.matches('.focus-view,.recording,.editor-fullscreen'))return true;
  const focused=document.activeElement;
  if(focused instanceof HTMLElement&&(focused.matches('input,textarea,select,[contenteditable=true]')||focused.closest('[contenteditable=true]')))return true;
  if(otherDialog()||document.querySelector('details.palette-dropdown[open],details[open]:focus-within'))return true;
  // These states already come from the corresponding real tool controller.
  const selectors:Record<string,string>={metronome:'#start[aria-pressed=true]',lava:'#lava-toggle[aria-pressed=true]',sound:'#play[aria-pressed=true],#video-record[aria-pressed=true],#wav-record[aria-pressed=true]',relax:'html[data-relax-state=running],#start:disabled',barcode:'[aria-busy=true],[data-state=scanning],[data-state=requesting]'};
  return Boolean(selectors[project]&&document.querySelector(selectors[project]));
 }
 function resultBlock(){
  if(otherDialog()||document.querySelector('#game-audio-settings[open],#doku-settings[open]'))return null;
  return Array.from(document.querySelectorAll<HTMLElement>('[data-game-result-support]')).find(visible)??null;
 }
 async function check(){
  if(disposed)return;
  if(gameBlock&&!visible(gameBlock))restoreGame();
  if(!allowed()){hide();return;}
  if(dialog.open){if(document.hidden||otherDialog())dialog.close();return;}
  if(optedOut||document.hidden||working||performance.now()-lastInteraction<8000)return;
  if(project==='games'?!resultBlock():host.dataset.eligible!=='true'||busy())return;
  working=true;
  try{await exclusive(async()=>{
   const state=readSupportState(localStorage.getItem(key),Date.now());optedOut=state.disabled;
   const milestone=pendingSupportMilestone(state);if(state.disabled||!milestone||displayedVisit===`${state.year}:${state.visits}`)return;
   // Re-check after acquiring the cross-tab lock, immediately before display.
   if(document.hidden||performance.now()-lastInteraction<8000||!allowed())return;
   let target:HTMLElement;
   if(project==='games'){
    const block=resultBlock();if(!block)return;write(state);
    block.querySelector('strong')!.textContent=copy.gameTitle;block.querySelector('p')!.textContent=copy.gameBody;
    block.querySelector<HTMLElement>('[data-support-choice]')!.hidden=false;
    block.dataset.supportMilestone=String(milestone);block.setAttribute('aria-label',copy.gameTitle);gameBlock=block;target=block;
   }else{
    if(busy())return;write(state); // Prove storage still works before opening.
    dialog.showModal();target=dialog;
   }
   // A regular game-over support block is not a displayed milestone. Only this
   // explicit, visible presentation may consume the pending threshold.
   await new Promise<void>(resolve=>{
    const finish=()=>{clearTimeout(timeout);document.removeEventListener('visibilitychange',finish);resolve();};
    const timeout=setTimeout(finish,250);document.addEventListener('visibilitychange',finish,{once:true});requestAnimationFrame(finish);
   });
   if(!visible(target)||document.hidden||otherDialog()||!allowed()){hide();return;}
   displayedVisit=`${state.year}:${state.visits}`;write({...state,shown:milestone});
  });}finally{working=false;}
 }
 async function disable(input:HTMLInputElement){
  await exclusive(()=>{
   if(input.checked){const state=readSupportState(localStorage.getItem(key),Date.now());if(!state.disabled)previousPreference=state;write({version:1,disabled:true});optedOut=true;}
   else if(previousPreference){write(readSupportState(JSON.stringify(previousPreference),Date.now()));optedOut=false;previousPreference=null;}
  });
  input.checked=optedOut;
 }
 host.querySelectorAll('[data-support-close]').forEach(button=>button.addEventListener('click',()=>dialog.close()));
 document.querySelectorAll<HTMLInputElement>('[data-support-optout]').forEach(input=>input.addEventListener('change',()=>void disable(input)));
 // Do not let existing global tool shortcuts react to modal keyboard input.
 const guard=(event:KeyboardEvent)=>{if(dialog.open)event.stopPropagation();};
 window.addEventListener('keydown',guard,true);window.addEventListener('keyup',guard,true);
 const interact=(event:Event)=>{
  if(!event.isTrusted||document.hidden)return;
  if(event.type!=='pointermove')lastInteraction=performance.now();
  void activity();
 };
 for(const name of ['pointerdown','pointermove','keydown','input','wheel','scroll'])window.addEventListener(name,interact,{passive:true,capture:true});
 const focus=()=>{lastInteraction=performance.now();void activity(true);};window.addEventListener('focus',focus);
 const visibility=()=>{if(!document.hidden)focus();};document.addEventListener('visibilitychange',visibility);
 const clear=()=>{hide();optedOut=false;lastWrite=0;displayedVisit='';try{localStorage.removeItem(key);localStorage.removeItem(leaseKey);}catch{fail();}};
 document.addEventListener('preferences-cleared',clear);
 const enabled=()=>{lastInteraction=performance.now();void activity(true);};document.addEventListener('storage-enabled',enabled);
 const storage=(event:StorageEvent)=>{
  if(event.key===consent||event.key===null){if(!allowed())clear();else{optedOut=false;void activity(true);}}
  else if(event.key===key){try{optedOut=readSupportState(localStorage.getItem(key),Date.now()).disabled;if(optedOut)hide();}catch{fail();}}
 };
 window.addEventListener('storage',storage);
 const timer=window.setInterval(()=>void check(),2000);void activity(true);
 window.addEventListener('pagehide',event=>{
  hide();if(event.persisted)return;disposed=true;clearInterval(timer);
  for(const name of ['pointerdown','pointermove','keydown','input','wheel','scroll'])window.removeEventListener(name,interact,true);
  window.removeEventListener('keydown',guard,true);window.removeEventListener('keyup',guard,true);
  window.removeEventListener('focus',focus);window.removeEventListener('storage',storage);
  document.removeEventListener('preferences-cleared',clear);document.removeEventListener('storage-enabled',enabled);document.removeEventListener('visibilitychange',visibility);
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)focus();});
}
