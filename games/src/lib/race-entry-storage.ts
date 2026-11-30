// Bump the revision when the notices requiring acknowledgement change.
export const ENTRY_CONFIRMATION_KEY='jacktools.racer.entry-confirmation.v1';
export const ENTRY_CONFIRMATION_REVISION='2026-11-30.1';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function entryConfirmationStore(storage:Store|null){
 return {
  read(){try{const value=JSON.parse(storage?.getItem(ENTRY_CONFIRMATION_KEY)||'null');return value?.revision===ENTRY_CONFIRMATION_REVISION&&value?.confirmed===true;}catch{return false;}},
  save(){try{if(!storage)return false;storage.setItem(ENTRY_CONFIRMATION_KEY,JSON.stringify({revision:ENTRY_CONFIRMATION_REVISION,confirmed:true}));return true;}catch{return false;}},
  clear(){try{storage?.removeItem(ENTRY_CONFIRMATION_KEY);return true;}catch{return false;}},
 };
}
