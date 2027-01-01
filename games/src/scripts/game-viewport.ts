import {GAME_EXIT_REQUEST,type GameExitRequest} from '../lib/game-viewport';
const widget=document.querySelector<HTMLElement>('[data-game-exit]');
if(widget){
 const shell=document.querySelector<HTMLElement>('#race-shell,#circuit-shell,#classic-shell,#robby-shell,#jackdoku-shell,#fighter-shell');
 // A fullscreen element only contains its own descendants. Keep the same exit
 // control and confirmation available in optional native browser fullscreen too.
 shell?.append(widget);
 // The HUD may wrap, change height or use a different inset at a breakpoint.
 // Follow its visible action row instead of duplicating per-game pixel offsets.
 // Keep the value on the widget: cloned dialog exits retain their own inset.
 const actions=shell?.querySelector<HTMLElement>('.race-hud-actions,.classic-hud-actions,.robby-hud-actions,.doku-hud-actions,.fighter-hud-actions');
 if(actions){
  const link=widget.querySelector<HTMLElement>('[data-game-exit-link]')!;
  const align=()=>{
   const anchor=[...actions.querySelectorAll('button')].find(button=>button.getBoundingClientRect().height>0&&getComputedStyle(button).visibility!=='hidden');
   if(!anchor){widget.style.removeProperty('--game-exit-hud-top');return;}
   const rect=anchor.getBoundingClientRect(),top=Math.max(0,rect.top+(rect.height-link.getBoundingClientRect().height)/2);
   widget.style.setProperty('--game-exit-hud-top',top+'px');
  };
  // Only the fixed exit moves; the measured HUD layout is not changed. Update
  // immediately so safe-area or breakpoint changes cannot leave a stale frame.
  const resize=new ResizeObserver(align);
  resize.observe(actions);if(actions.parentElement)resize.observe(actions.parentElement);
  const preferences=new MutationObserver(align);
  preferences.observe(document.body,{attributes:true,attributeFilter:['style','class']});
  preferences.observe(document.documentElement,{attributes:true});
  window.addEventListener('resize',align);document.addEventListener('fullscreenchange',align);
  window.addEventListener('pageshow',align);void document.fonts.ready.then(align);
  window.addEventListener('pagehide',event=>{
   if(event.persisted)return;
   resize.disconnect();preferences.disconnect();
   window.removeEventListener('resize',align);document.removeEventListener('fullscreenchange',align);window.removeEventListener('pageshow',align);
  });
  align();
 }
 const dialog=widget.querySelector<HTMLDialogElement>('#game-exit-dialog')!;
 let origin:HTMLElement|null=null;
 const close=()=>{dialog.close();origin?.focus({preventScroll:true});};
 widget.querySelector('[data-game-exit-stay]')!.addEventListener('click',close);
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 // Native buttons/links keep their Enter/Space behaviour; game shortcuts must
 // never resume a run or capture a binding inside the confirmation dialog.
 widget.addEventListener('keydown',event=>event.stopPropagation());
 const exit=(event:MouseEvent)=>{
  if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const request:GameExitRequest={needsConfirmation:false};
  shell?.dispatchEvent(new CustomEvent(GAME_EXIT_REQUEST,{detail:request}));
  if(!request.needsConfirmation)return; // ordinary localized link, no JS required
  event.preventDefault();origin=event.currentTarget as HTMLElement;
  if(!dialog.open)dialog.showModal();
 };
 widget.querySelector<HTMLAnchorElement>('[data-game-exit-link]')!.addEventListener('click',exit);
 // Native information dialogs make the background inert. Their own X keeps
 // navigation to Games reachable without granting consent or starting a game.
 for(const entry of document.querySelectorAll<HTMLDialogElement>('#race-entry-dialog,#invaders-entry,#robby-entry,#doku-entry,#fighter-entry')){
  const link=widget.querySelector<HTMLAnchorElement>('[data-game-exit-link]')!.cloneNode(true) as HTMLAnchorElement;
  link.classList.add('game-exit-entry');link.addEventListener('click',exit);entry.append(link);
  entry.addEventListener('keydown',event=>{if(event.target===link)event.stopPropagation();});
 }
}
