import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ACK_KEY,ACK_REVISION,invadersConfirmationStore} from '../src/lib/invaders-storage.ts';
import {ENTRY_CONFIRMATION_KEY,entryConfirmationStore} from '../src/lib/race-entry-storage.ts';
test('Invaders retains the current acknowledgement marker, separate from Racer',()=>{
 const memory=new Map<string,string>(),storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value);},removeItem:(key:string)=>{memory.delete(key);}};
 const invaders=invadersConfirmationStore(storage),racer=entryConfirmationStore(storage);
 assert.equal(invaders.read(),false);racer.save();assert.equal(invaders.read(),false);
 memory.set(ACK_KEY,'accepted-2026-12-26');assert.equal(invaders.read(),true);
 invaders.clear();assert.equal(invaders.read(),false);assert.equal(racer.read(),true);
 invaders.save();assert.equal(memory.get(ACK_KEY),ACK_REVISION);assert.equal(invaders.read(),true);
 assert.ok(memory.has(ENTRY_CONFIRMATION_KEY));
 for(const value of ['','true','accepted-v0','accepted-v2','{}','{"confirmed":true}']){memory.set(ACK_KEY,value);assert.equal(invaders.read(),false);}
});
test('Invaders storage failure is safe and reports that confirmation is page-only',()=>{
 const blocked={getItem:()=>{throw Error('blocked');},setItem:()=>{throw Error('blocked');},removeItem:()=>{throw Error('blocked');}};
 const store=invadersConfirmationStore(blocked);assert.equal(store.read(),false);assert.equal(store.save(),false);assert.equal(store.clear(),false);
 assert.equal(invadersConfirmationStore(null).save(),false);
});
