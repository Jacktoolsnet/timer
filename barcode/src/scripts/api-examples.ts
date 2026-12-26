/** Copy only on request; opening an example uses a normal, protected new-tab link. */
import {hideErrorToast,showErrorToast} from './error-toast';
const examples=[...document.querySelectorAll<HTMLElement>('.api-url-example')];
let copyAttempt=0;
for(const example of examples){
 const button=example.querySelector<HTMLButtonElement>('[data-copy-example]')!;
 const code=example.querySelector<HTMLElement>('pre code')!;
 const status=example.querySelector<HTMLElement>('[role=status]')!;
 button.addEventListener('click',async()=>{
  const attempt=++copyAttempt;
  hideErrorToast();
  for(const other of examples){
   delete other.querySelector<HTMLButtonElement>('[data-copy-example]')!.dataset.copied;
   const message=other.querySelector<HTMLElement>('[role=status]')!;
   message.textContent='';message.classList.add('sr-only');delete message.dataset.error;
  }
  try{
   await navigator.clipboard.writeText(code.textContent||'');
   if(attempt!==copyAttempt)return;
   button.dataset.copied='true';status.textContent=example.dataset.copySuccess!;
  }catch{
   if(attempt!==copyAttempt)return;
   example.querySelector<HTMLElement>('pre')!.focus({preventScroll:true});
   const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(code);
   selection?.removeAllRanges();selection?.addRange(range);
   showErrorToast(example.dataset.copyError!);
  }
 });
 button.disabled=false;
}
