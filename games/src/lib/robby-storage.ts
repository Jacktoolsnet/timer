export const ROBBY_ACK_KEY='jacktools.robby-quest.entry.v1';
export const ROBBY_ACK_REVISION='2026-12-26.2';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function robbyConfirmationStore(storage:Store|null){return {
 read(){try{return storage?.getItem(ROBBY_ACK_KEY)===ROBBY_ACK_REVISION;}catch{return false;}},
 save(){try{if(!storage)return false;storage.setItem(ROBBY_ACK_KEY,ROBBY_ACK_REVISION);return true;}catch{return false;}},
 clear(){try{storage?.removeItem(ROBBY_ACK_KEY);return true;}catch{return false;}}
};}
