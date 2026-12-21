import {entryConfirmationStore,ENTRY_CONFIRMATION_KEY} from './race-entry-storage';
type EntryOptions={storageKey?:string;store?:typeof entryConfirmationStore;ids?:{confirm:string;revoke:string;status:string}};
/** Versioned browser-local acknowledgement, not ad consent or verified age.
 * No birth date, identity or acknowledgement is uploaded. */
export function createRaceEntry(dialog:HTMLDialogElement,onInvalidated:()=>void=()=>{},options:EntryOptions={}){
 const ids=options.ids??{confirm:"race-entry-confirm",revoke:"race-entry-revoke",status:"race-entry-save-status"};
 const form=dialog.querySelector<HTMLFormElement>('form')!;
 const checks=[...form.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
 const confirm=dialog.querySelector<HTMLButtonElement>('#'+ids.confirm)!;
 const revoke=dialog.querySelector<HTMLButtonElement>('#'+ids.revoke)!;
 let storage:Storage|null=null;try{storage=window.localStorage;}catch{/* page-only fallback */}
 const saved=(options.store??entryConfirmationStore)(storage);
 const saveStatus=dialog.querySelector<HTMLElement>('#'+ids.status)!;
 const storageError=()=>{saveStatus.textContent=dialog.dataset.saveUnavailable||'';};
 let accepted=false,proceed:(()=>void)|undefined;
 const valid=()=>checks.length===3&&checks.every(input=>input.checked);
 // Only a complete, current revision restores all three confirmations.
 const reset=()=>{accepted=false;proceed=undefined;for(const check of checks)check.checked=false;confirm.disabled=true;revoke.hidden=true;};
 reset();
 if(saved.read()){accepted=true;for(const check of checks)check.checked=true;confirm.disabled=false;}
 const invalidate=()=>{const wasAccepted=accepted;reset();if(!saved.clear())storageError();if(wasAccepted)onInvalidated();};
 form.addEventListener('change',()=>{confirm.disabled=!valid();if(!valid()&&accepted){const selection=checks.map(check=>check.checked);invalidate();checks.forEach((check,i)=>{check.checked=selection[i];});}});
 revoke.addEventListener('click',invalidate);
 form.addEventListener('submit',event=>{
  event.preventDefault();if(!valid())return;
  accepted=true;saveStatus.textContent='';if(!saved.save())storageError();const callback=proceed;proceed=undefined;dialog.close();callback?.();
 });
 // This acknowledgement dialog is dismissed only by explicit confirmation or
 // navigation, never by Escape / a native browser close request.
 dialog.addEventListener('cancel',event=>event.preventDefault());
 dialog.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();}
 },{capture:true});
 dialog.addEventListener('close',()=>{if(!dialog.open)proceed=undefined;});
 const refresh=()=>{
  if(accepted&&!saved.read()){invalidate();if(!dialog.open)dialog.showModal();}
 };
 window.addEventListener('storage',event=>{if(event.key===(options.storageKey??ENTRY_CONFIRMATION_KEY)||event.key===null)refresh();});
 document.addEventListener('entry-confirmation-cleared',()=>{invalidate();if(!dialog.open)dialog.showModal();});
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
 return {request(callback:()=>void){
  if(accepted){callback();return;}
  if(dialog.open)return;
  proceed=callback;revoke.hidden=true;confirm.disabled=!valid();dialog.showModal();
 },review(callback:()=>void){
  if(dialog.open)return;
  proceed=callback;revoke.hidden=!accepted;confirm.disabled=!valid();dialog.showModal();
 },get open(){return dialog.open;},get accepted(){return accepted;}};
}
