/** A single, persistent error notification. Never steals focus or hides reading instructions on a timer. */
let initialized=false,returnFocus:HTMLElement|undefined;
function elements(){
 const toast=document.querySelector<HTMLElement>('#barcode-toast')!;
 const message=document.querySelector<HTMLElement>('#barcode-toast-message')!;
 if(!initialized){
  initialized=true;
  document.querySelector('#barcode-toast-close')!.addEventListener('click',hideErrorToast);
  toast.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();hideErrorToast();}});
  window.addEventListener('pagehide',hideErrorToast);
 }
 return {toast,message};
}
export function hideErrorToast(){
 const {toast,message}=elements(),restore=toast.contains(document.activeElement);
 toast.hidden=true;message.textContent='';
 if(restore){
  const target=returnFocus?.isConnected&&returnFocus!==document.body&&returnFocus.getClientRects().length&&!returnFocus.matches(':disabled')?returnFocus:document.querySelector<HTMLElement>('#reader-file,#barcode-form input:not(:disabled),[data-copy-example]');
  target?.focus({preventScroll:true});
 }
 returnFocus=undefined;
}
export function showErrorToast(text:string){
 if(!text){hideErrorToast();return;}
 const {toast,message}=elements();
 if(document.activeElement instanceof HTMLElement&&!toast.contains(document.activeElement))returnFocus=document.activeElement;
 toast.hidden=false;message.textContent=text;
}
