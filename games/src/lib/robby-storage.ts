export const ROBBY_ACK_KEY='jacktools.robby-quest.entry.v1';
export const ROBBY_ACK_REVISION='2026-12-27';
export const ROBBY_LAST_LEVEL_KEY='jacktools.robby-quest.last-level.v1';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
/** Only the last started level number, not an attempt, score or player ID.
 * Public values are one-based; the game uses zero-based indices. */
export function robbyLevelStore(storage:Pick<Storage,'getItem'|'setItem'>|null,levelCount:number){
 const valid=(index:number)=>Number.isInteger(index)&&index>=0&&index<levelCount;
 return {
  read(){
   try{
    const saved=storage?.getItem(ROBBY_LAST_LEVEL_KEY);
    if(!saved||!/^\d+$/.test(saved))return 0;
    const index=Number(saved)-1;return valid(index)?index:0;
   }catch{return 0;}
  },
  save(index:number){
   if(!valid(index))return false;
   try{if(!storage)return false;storage.setItem(ROBBY_LAST_LEVEL_KEY,String(index+1));return true;}catch{return false;}
  },
 };
}
export function robbyConfirmationStore(storage:Store|null){return {
 read(){try{return storage?.getItem(ROBBY_ACK_KEY)===ROBBY_ACK_REVISION;}catch{return false;}},
 save(){try{if(!storage)return false;storage.setItem(ROBBY_ACK_KEY,ROBBY_ACK_REVISION);return true;}catch{return false;}},
 clear(){try{storage?.removeItem(ROBBY_ACK_KEY);return true;}catch{return false;}}
};}
