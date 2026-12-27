import test from 'node:test';
import assert from 'node:assert/strict';
import {robbyLevelStore,ROBBY_LAST_LEVEL_KEY} from '../src/lib/robby-storage.ts';

function memory(){
 const values=new Map<string,string>();
 return {values,getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
}
test('only the last level number is stored, using a stable locale-independent key',()=>{
 const storage=memory(),store=robbyLevelStore(storage,100);
 assert.equal(store.read(),0);assert.equal(storage.values.size,0);
 for(const index of [0,36,99]){
  assert.equal(store.save(index),true);
  assert.deepEqual([...storage.values],[[ROBBY_LAST_LEVEL_KEY,String(index+1)]]);
  assert.equal(robbyLevelStore(storage,100).read(),index);
 }
 assert.equal(robbyLevelStore(storage,80).read(),0);
});
test('missing, corrupt and out-of-campaign values safely select the first level',()=>{
 const storage=memory(),store=robbyLevelStore(storage,100);
 for(const value of ['', '0','-1','101','999999999999999999999','NaN','Infinity','1.5','2e1','{}','null',' 37 ','37junk']){
  storage.values.set(ROBBY_LAST_LEVEL_KEY,value);
  assert.equal(store.read(),0,value);
 }
 store.save(36);
 for(const index of [-1,100,Infinity,NaN,1.5])assert.equal(store.save(index),false);
 assert.equal(store.read(),36);
});
test('unavailable storage and quota failures do not prevent playing',()=>{
 const blocked={getItem:()=>{throw new Error('blocked');},setItem:()=>{throw new Error('quota');}};
 for(const storage of [null,blocked]){
  const store=robbyLevelStore(storage,100);
  assert.equal(store.read(),0);assert.equal(store.save(36),false);
 }
 const readOnly={getItem:()=> '37',setItem:blocked.setItem};
 assert.equal(robbyLevelStore(readOnly,100).read(),36);
 assert.equal(robbyLevelStore(readOnly,100).save(99),false);
});
