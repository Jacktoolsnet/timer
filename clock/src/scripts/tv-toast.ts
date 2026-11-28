/** Move into the open dialog so the notification remains above its modal backdrop. */
export function createTvToast(root:HTMLElement){
 const toast=document.createElement('div');toast.id='tv-toast';toast.className='tv-toast';toast.hidden=true;
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
 const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M12 8v5m0 4h.01M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z');icon.append(path);
 const message=document.createElement('span');message.setAttribute('role','alert');message.setAttribute('aria-atomic','true');
 const close=document.createElement('button');close.type='button';close.textContent='×';
 toast.append(icon,message,close);root.append(toast);
 let timer:number|undefined;
 function hide(){window.clearTimeout(timer);toast.hidden=true;message.textContent='';}
 close.addEventListener('click',hide);
 return {show(text:string,closeLabel:string){
  window.clearTimeout(timer);
  const dialog=document.getElementById('tv-dialog') as HTMLDialogElement|null;
  (dialog?.open?dialog:root).append(toast);
  close.setAttribute('aria-label',closeLabel);close.title=closeLabel;
  toast.hidden=false;message.textContent=text;
  timer=window.setTimeout(hide,5000);
 }};
}
