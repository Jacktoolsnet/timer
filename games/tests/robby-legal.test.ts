import test from 'node:test';
import assert from 'node:assert/strict';
import {robbyLegalCopy,ROBBY_LEGAL_DATE,ROBBY_PRIVACY_TOPICS,ROBBY_TERMS_TOPICS} from '../src/lib/robby-legal-copy.ts';
import {robbyConfirmationStore,ROBBY_ACK_KEY,ROBBY_ACK_REVISION} from '../src/lib/robby-storage.ts';

for(const lang of ['de','en','es','fr'] as const){
 test(`${lang}: legal notices cover the current local, network and publication features`,()=>{
  const c=robbyLegalCopy[lang];
  assert.deepEqual(Object.keys(c.privacy),[...ROBBY_PRIVACY_TOPICS]);assert.deepEqual(Object.keys(c.terms),[...ROBBY_TERMS_TOPICS]);
  for(const section of [...Object.values(c.privacy),...Object.values(c.terms)]){
   assert.ok(section.title.length>0);assert.ok(section.paragraphs.length>0);assert.ok(section.paragraphs.every(p=>p.length>60));
  }
  assert.ok(c.privacy.scope.paragraphs.join(' ').includes('{levels}'));
  assert.ok(c.terms.campaign.paragraphs.join(' ').includes('{levels}'));
  for(const [section,value] of [['confirmation','18'],['retention','24'],['retention','Europe/Berlin'],['security','15'],['hosting','30'],['bases','TDDDG'],['rights','21']] as const)assert.ok(c.privacy[section].paragraphs.join(' ').includes(value));
  assert.ok(c.terms.participation.paragraphs.join(' ').includes('18'));
 });
}
test('updated legal revision invalidates previous acknowledgements without changing the storage key',()=>{
 assert.equal(ROBBY_LEGAL_DATE,'2026-12-27');assert.notEqual(ROBBY_ACK_REVISION,'2026-12-26.2');
 const values=new Map([[ROBBY_ACK_KEY,'2026-12-26.2']]);
 const store=robbyConfirmationStore({getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value);},removeItem:key=>{values.delete(key);}});
 assert.equal(store.read(),false);assert.equal(store.save(),true);assert.equal(values.get(ROBBY_ACK_KEY),ROBBY_ACK_REVISION);assert.equal(store.read(),true);
 store.clear();assert.equal(store.read(),false);
});
