// Preserve existing game confirmations when replacing the orbital prototype.
export const ACK_KEY='jacktools-invaders-entry-v1';
// Bump this marker when the game notices requiring acknowledgement change.
export const ACK_REVISION='accepted-v1';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
/** Separate from Racer, advertising consent and optional appearance storage. */
export function invadersConfirmationStore(storage:Store|null){
 return {
  read(){try{return storage?.getItem(ACK_KEY)===ACK_REVISION;}catch{return false;}},
  save(){try{if(!storage)return false;storage.setItem(ACK_KEY,ACK_REVISION);return true;}catch{return false;}},
  clear(){try{storage?.removeItem(ACK_KEY);return true;}catch{return false;}},
 };
}
