/** Retired acknowledgements are not age checks, storage choices or publication
 * permissions. Delete only these obsolete keys; never infer a new permission. */
export const LEGACY_GAME_ENTRY_KEYS=[
 'jacktools.racer.entry-confirmation.v1',
 'jacktools-invaders-entry-v1',
 'jacktools.robby-quest.entry.v1',
 'jacktools.jackdoku.entry.v1',
] as const;
export function retireGameEntryConfirmations(storage:Pick<Storage,'removeItem'>|null){
 for(const key of LEGACY_GAME_ENTRY_KEYS){try{storage?.removeItem(key);}catch{/* Storage is optional; the game must remain accessible. */}}
}
