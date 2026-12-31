import test from 'node:test';
import assert from 'node:assert/strict';
import {robbyLegalCopy,ROBBY_LEGAL_DATE,ROBBY_PRIVACY_TOPICS,ROBBY_TERMS_TOPICS} from '../src/lib/robby-legal-copy.ts';
import {gameConfirmationCopy} from '../src/lib/game-information-copy.ts';
import {retireGameEntryConfirmations} from '../src/lib/game-entry-migration.ts';

for(const lang of ['de','en','es','fr'] as const){
 test(`${lang}: legal notices cover the current local, network and publication features`,()=>{
  const c=robbyLegalCopy[lang];
  assert.deepEqual(Object.keys(c.privacy),[...ROBBY_PRIVACY_TOPICS]);assert.deepEqual(Object.keys(c.terms),[...ROBBY_TERMS_TOPICS]);
  for(const section of [...Object.values(c.privacy),...Object.values(c.terms)]){
   assert.ok(section.title.length>0);assert.ok(section.paragraphs.length>0);assert.ok(section.paragraphs.every(p=>p.length>60));
  }
  assert.ok(c.privacy.scope.paragraphs.join(' ').includes('{levels}'));
  assert.ok(c.terms.campaign.paragraphs.join(' ').includes('{levels}'));
  for(const [section,value] of [['retention','24'],['retention','Europe/Berlin'],['security','15'],['hosting','30'],['bases','TDDDG'],['rights','21']] as const)assert.ok(c.privacy[section].paragraphs.join(' ').includes(value));
  assert.ok(!c.terms.participation.paragraphs.join(' ').includes('18'));
  assert.deepEqual(c.privacy.confirmation.paragraphs,[gameConfirmationCopy[lang].storageBody]);
 });
}
test('new notices retire old acknowledgements rather than request a new age declaration',()=>{
 assert.equal(ROBBY_LEGAL_DATE,'2026-12-31');
 const values=new Map([['jacktools.robby-quest.entry.v1','2026-12-26.2'],['jacktools.robby-quest.last-level.v1','60']]);
 retireGameEntryConfirmations({removeItem:key=>{values.delete(key);}});
 assert.equal(values.get('jacktools.robby-quest.entry.v1'),undefined);assert.equal(values.get('jacktools.robby-quest.last-level.v1'),'60');
});
