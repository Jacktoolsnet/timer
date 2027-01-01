/** Non-blocking, local game feedback. A manual popover also stays above native
 * dialogs and inside browser fullscreen; older browsers use a fixed fallback. */
export function createGameToast(shell:HTMLElement){
 const node=document.createElement('div');node.className='game-toast';node.dataset.gameToast='';node.dataset.visible='false';node.hidden=true;
 node.setAttribute('role','status');node.setAttribute('aria-live','polite');node.setAttribute('aria-atomic','true');
 node.innerHTML='<span class="game-toast-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" focusable="false"><path d="m5 12 4 4L19 6"/></svg></span><span data-game-toast-message></span>';
 const message=node.querySelector<HTMLElement>('[data-game-toast-message]')!;
 let timer:number|undefined,fade:number|undefined,host:HTMLDialogElement|null=null,disposed=false;
 const native=typeof node.showPopover==='function';if(native)node.setAttribute('popover','manual');
 shell.append(node);
 function hide(immediate=false){
  window.clearTimeout(timer);window.clearTimeout(fade);timer=fade=undefined;node.dataset.visible='false';
  host?.removeEventListener('close',onClose);host=null;
  const finish=()=>{if(native&&node.matches(':popover-open'))node.hidePopover();node.hidden=true;message.textContent='';fade=undefined;};
  if(immediate)finish();else fade=window.setTimeout(finish,180);
 }
 function onClose(){hide(true);}
 function onPageHide(){hide(true);}
 window.addEventListener('pagehide',onPageHide);
 return {
  show(text:string){
   if(disposed||!shell.isConnected||!text)return;hide(true);
   // Keep live announcements in the active modal's accessible subtree, without
   // moving focus or adding another modal. The popover itself has no backdrop.
   const focused=document.activeElement?.closest<HTMLDialogElement>('dialog[open]');
   host=focused&&shell.contains(focused)?focused:[...shell.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1)??null;
   (host??shell).append(node);host?.addEventListener('close',onClose);
   node.hidden=false;message.textContent=text;node.dataset.visible='true';
   if(native)try{node.showPopover();}catch{node.removeAttribute('popover');}
   timer=window.setTimeout(()=>hide(),3000);
  },
  hide:()=>hide(true),
  dispose(){hide(true);disposed=true;window.removeEventListener('pagehide',onPageHide);node.remove();},
 };
}
