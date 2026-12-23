import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyRememberPublication} from '../src/lib/robby-publication.ts';
import {robbyBoardCopy} from '../src/lib/robby-board-copy.ts';
test('publication is ask-by-default, only an explicit remembered answer changes future decisions',()=>{
 assert.equal(robbyRememberPublication('ask',true,false),'ask');
 assert.equal(robbyRememberPublication('ask',false,false),'ask');
 assert.equal(robbyRememberPublication('ask',true,true),'always');
 assert.equal(robbyRememberPublication('ask',false,true),'never');
 assert.equal(robbyRememberPublication('always',false,false),'always');
 for(const lang of ['de','en','es','fr'] as const){const c=robbyBoardCopy(lang);assert.ok(c.publicationHelp&&c.offerBody&&c.remember&&c.autoFailed);}
});
