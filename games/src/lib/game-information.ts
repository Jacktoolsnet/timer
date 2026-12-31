import {retireGameEntryConfirmations} from './game-entry-migration';
import {gameConfirmationStore,GAME_CONFIRMATION_KEYS,GAME_CONFIRMATIONS_CLEARED,type ConfirmationGame} from './game-confirmations';

/** Acknowledging the notices and accepting the terms gates play. It grants no
 * optional data permissions. Revocation pauses; closing never silently resumes. */
export function createGameInformation(dialog:HTMLDialogElement,onRevoke:()=>void=()=>{}){
 let storage:Storage|null=null;try{storage=window.localStorage;}catch{/* Confirmations can last for this visit only. */}
 retireGameEntryConfirmations(storage);
 const game=dialog.dataset.confirmationGame as ConfirmationGame;
 if(!Object.hasOwn(GAME_CONFIRMATION_KEYS,game))throw new Error('Unknown confirmation game');
 const store=gameConfirmationStore(storage,game);
 const privacy=dialog.querySelector<HTMLInputElement>('[data-confirmation=privacy]')!;
 const terms=dialog.querySelector<HTMLInputElement>('[data-confirmation=terms]')!;
 const submit=dialog.querySelector<HTMLButtonElement>('[type=submit]')!;
 const unavailable=dialog.querySelector<HTMLElement>('[data-confirmation-storage]')!;
 let accepted=store.read(),after:(()=>void)|undefined;
 privacy.checked=terms.checked=accepted;
 function sync(){
  submit.disabled=!privacy.checked||!terms.checked;
  dialog.dataset.confirmed=String(accepted);
  dialog.setAttribute('closedby',accepted?'closerequest':'none');
 }
 function show(){if(!dialog.open){dialog.showModal();dialog.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});}}
 function revoke(){
  accepted=false;store.clear();sync();onRevoke();show();
 }
 for(const input of [privacy,terms])input.addEventListener('change',()=>{unavailable.hidden=true;revoke();});
 dialog.querySelector('form')!.addEventListener('submit',event=>{
  event.preventDefault();if(!privacy.checked||!terms.checked)return;
  accepted=true;unavailable.hidden=store.save();sync();dialog.close();
 });
 dialog.addEventListener('cancel',event=>{if(!accepted)event.preventDefault();});
 dialog.addEventListener('close',()=>{
  if(!accepted){show();return;}
  const callback=after;after=undefined;callback?.();
 });
 const refresh=()=>{
  // Cross-tab confirmation never starts a game or dismisses its dialog. Only
  // revocation is immediate; this tab requires an explicit confirmation again.
  if(!store.read()){
   privacy.checked=terms.checked=false;revoke();
  }
 };
 window.addEventListener('storage',event=>{if(event.key===store.key||event.key===null)refresh();});
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
 document.addEventListener(GAME_CONFIRMATIONS_CLEARED,()=>{privacy.checked=terms.checked=false;revoke();});
 sync();
 return {
  request(callback:()=>void){if(dialog.open)return;if(accepted){callback();return;}after=callback;show();},
  review(callback:()=>void){if(dialog.open)return;after=callback;show();},
  get accepted(){return accepted;},
  get open(){return dialog.open;},
 };
}
