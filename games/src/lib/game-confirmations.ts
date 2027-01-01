/** Per-game, versioned acknowledgements. Never an age check, tracking consent,
 * storage preference or permission to publish results. */
export const GAME_CONFIRMATION_REVISION='2026-12-31.1';
export const GAME_CONFIRMATION_KEYS={
 racer:'jacktools.games.racer.confirmations.v1',
 invaders:'jacktools.games.invaders.confirmations.v1',
 robby:'jacktools.games.robby.confirmations.v1',
 doku:'jacktools.games.doku.confirmations.v1',
 fighter:'jacktools.games.calcu-fighter.confirmations.v1',
} as const;
export type ConfirmationGame=keyof typeof GAME_CONFIRMATION_KEYS;
export const GAME_CONFIRMATIONS_CLEARED='jacktools:game-confirmations-cleared';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export function gameConfirmationStore(storage:Store|null,game:ConfirmationGame){
 const key=GAME_CONFIRMATION_KEYS[game];
 return {
  key,
  read(){try{const data=JSON.parse(storage?.getItem(key)||'null');return data?.revision===GAME_CONFIRMATION_REVISION&&data?.privacy===true&&data?.terms===true;}catch{return false;}},
  save(){try{if(!storage)return false;storage.setItem(key,JSON.stringify({revision:GAME_CONFIRMATION_REVISION,privacy:true,terms:true}));return true;}catch{return false;}},
  clear(){try{storage?.removeItem(key);}catch{/* In-memory revocation still applies. */}},
 };
}
export function clearGameConfirmations(storage:Pick<Storage,'removeItem'>|null){
 for(const key of Object.values(GAME_CONFIRMATION_KEYS)){try{storage?.removeItem(key);}catch{/* Clear all accessible keys even if one fails. */}}
}
