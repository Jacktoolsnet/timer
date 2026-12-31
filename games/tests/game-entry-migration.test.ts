import test from 'node:test';
import assert from 'node:assert/strict';
import {LEGACY_GAME_ENTRY_KEYS,retireGameEntryConfirmations} from '../src/lib/game-entry-migration.ts';

test('only obsolete age/entry markers are retired, never turned into another permission',()=>{
 const kept={
  'jacktools.games.storage-consent.v1':'enabled',
  'jacktools.games.appearance.v1':'existing appearance',
  'jacktools.neon-racer.records.v1':'existing personal bests',
  'jacktools.robby-quest.last-level.v1':'60',
  'jacktools.jackdoku.run.v1':'existing puzzle',
  'jacktools.jackdoku.settings.v1':'existing settings',
  'jacktools.jackdoku.stats.v1':'existing bests',
 };
 const data=new Map<string,string>([...Object.entries(kept),...LEGACY_GAME_ENTRY_KEYS.map(key=>[key,'old-confirmation'] as [string,string])]);
 const removed:string[]=[];
 const store={removeItem(key:string){removed.push(key);data.delete(key);}};
 retireGameEntryConfirmations(store);
 assert.deepEqual(Object.fromEntries(data),kept);assert.deepEqual(removed,[...LEGACY_GAME_ENTRY_KEYS]);
 retireGameEntryConfirmations(store);assert.deepEqual(Object.fromEntries(data),kept);
});

test('blocked storage, missing storage and a failed individual removal cannot gate gameplay',()=>{
 assert.doesNotThrow(()=>retireGameEntryConfirmations(null));
 assert.doesNotThrow(()=>retireGameEntryConfirmations({removeItem(){throw new Error('Blocked');}}));
 const visited:string[]=[];
 retireGameEntryConfirmations({removeItem(key){visited.push(key);if(key===LEGACY_GAME_ENTRY_KEYS[0])throw new Error('Blocked');}});
 assert.deepEqual(visited,[...LEGACY_GAME_ENTRY_KEYS]);
});
