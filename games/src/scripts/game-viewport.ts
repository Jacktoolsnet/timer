import {GAME_EXIT_REQUEST,type GameExitRequest} from '../lib/game-viewport';
const widget=document.querySelector<HTMLElement>('[data-game-exit]');
if(widget){
 const shell=document.querySelector<HTMLElement>('#race-shell,#circuit-shell,#classic-shell,#robby-shell,#jackdoku-shell');
 // A fullscreen element only contains its own descendants. Keep the same exit
 // control and confirmation available in optional native browser fullscreen too.
 shell?.append(widget);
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
 // The required consent dialog makes the rest of the page inert. Navigation is
 // still allowed: its X returns to Games without dismissing or accepting consent.
 for(const entry of document.querySelectorAll<HTMLDialogElement>('#race-entry-dialog,#invaders-entry,#robby-entry,#doku-entry')){
  const link=widget.querySelector<HTMLAnchorElement>('[data-game-exit-link]')!.cloneNode(true) as HTMLAnchorElement;
  link.classList.add('game-exit-entry');link.addEventListener('click',exit);entry.append(link);
  entry.addEventListener('keydown',event=>{if(event.target===link)event.stopPropagation();});
 }
}
