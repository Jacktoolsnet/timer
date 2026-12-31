import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GAME_CONFIRMATION_KEYS,GAME_CONFIRMATION_REVISION,gameConfirmationStore,clearGameConfirmations} from '../src/lib/game-confirmations.ts';
function memory(){const data=new Map<string,string>();return {data,getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};}
test('new confirmations are explicit, versioned and separate for each game (all Racer modes share one)',()=>{
 const storage=memory();storage.setItem('jacktools.racer.entry-confirmation.v1',JSON.stringify({confirmed:true,revision:GAME_CONFIRMATION_REVISION}));
 for(const game of Object.keys(GAME_CONFIRMATION_KEYS) as (keyof typeof GAME_CONFIRMATION_KEYS)[]){
  const store=gameConfirmationStore(storage,game);assert.equal(store.read(),false);assert.equal(store.save(),true);assert.equal(store.read(),true);
  assert.deepEqual(JSON.parse(storage.getItem(store.key)!),{revision:GAME_CONFIRMATION_REVISION,privacy:true,terms:true});
  for(const other of Object.keys(GAME_CONFIRMATION_KEYS).filter(g=>g!==game))assert.equal(storage.getItem(GAME_CONFIRMATION_KEYS[other as keyof typeof GAME_CONFIRMATION_KEYS]),null);
  store.clear();assert.equal(store.read(),false);
 }
 assert.ok(storage.getItem('jacktools.racer.entry-confirmation.v1'));
});
test('missing, corrupt, partial, age-only and stale confirmations never unlock play',()=>{
 const storage=memory(),store=gameConfirmationStore(storage,'doku');
 for(const raw of ['null','{','true','{}',JSON.stringify({revision:GAME_CONFIRMATION_REVISION,confirmed:true,age:true}),JSON.stringify({revision:'old',privacy:true,terms:true}),JSON.stringify({revision:GAME_CONFIRMATION_REVISION,privacy:true,terms:false}),JSON.stringify({revision:GAME_CONFIRMATION_REVISION,privacy:'true',terms:true})]){
  storage.setItem(store.key,raw);assert.equal(store.read(),false);
 }
});
test('clear only acknowledgement markers, never puzzle data, publication or appearance decisions',()=>{
 const storage=memory();for(const key of Object.values(GAME_CONFIRMATION_KEYS))storage.setItem(key,'confirmation');
 for(const key of ['jacktools.jackdoku.run.v1','jacktools.jackdoku.settings.v1','jacktools.games.storage-consent.v1','published-run'])storage.setItem(key,'preserve');
 clearGameConfirmations(storage);assert.equal(storage.data.size,4);for(const value of storage.data.values())assert.equal(value,'preserve');
});
test('unavailable storage is safe and does not fabricate remembered acknowledgements',()=>{
 for(const storage of [null,{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}}]){
  const store=gameConfirmationStore(storage,'robby');assert.equal(store.read(),false);assert.equal(store.save(),false);assert.doesNotThrow(()=>store.clear());assert.doesNotThrow(()=>clearGameConfirmations(storage));
 }
});
