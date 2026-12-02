import {test} from 'node:test';
import assert from 'node:assert/strict';
import {entryConfirmationStore,ENTRY_CONFIRMATION_KEY} from '../src/lib/race-entry-storage.ts';
test('entry marker stores only a notice revision and confirmation; malformed and outdated data cannot grant access',()=>{
 const memory=new Map<string,string>();const storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value);},removeItem:(key:string)=>{memory.delete(key);}};
 const store=entryConfirmationStore(storage);assert.equal(store.read(),false);assert.equal(store.save(),true);assert.equal(store.read(),true);
 assert.deepEqual(Object.keys(JSON.parse(memory.get(ENTRY_CONFIRMATION_KEY)!)).sort(),['confirmed','revision']);
 for(const value of ['bad','null','true','{"revision":"old","confirmed":true}','{"revision":"2026-12-02.1","confirmed":true}','{"revision":"2026-11-30.1","confirmed":true}','{"revision":"2026-11-30.1","confirmed":false}']){memory.set(ENTRY_CONFIRMATION_KEY,value);assert.equal(store.read(),false);}
 store.save();store.clear();assert.equal(store.read(),false);
});
test('blocked storage fails safely',()=>{
 const storage={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');},removeItem:()=>{throw Error('blocked');}};
 const store=entryConfirmationStore(storage);assert.equal(store.read(),false);assert.equal(store.save(),false);assert.equal(store.clear(),false);
 assert.equal(entryConfirmationStore(null).save(),false);
});
