import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_BINDINGS,bindingActions,assignKey,boundAction,keyLabel,allowedKey} from '../src/lib/race-keyboard.ts';
test('five unique default keys are arrows and Space, without hidden aliases',()=>{
 const b={...DEFAULT_BINDINGS};assert.equal(new Set(Object.values(b)).size,5);assert.equal(boundAction(b,'Space'),'pause');assert.equal(boundAction(b,'ArrowUp'),'gas');assert.equal(boundAction(b,'KeyP'),undefined);assert.equal(boundAction(b,'KeyW'),undefined);
 assert.deepEqual(bindingActions,['gas','brake','left','right','pause']);
});
test('custom assignments reject conflicts and reserved keys without losing the old binding',()=>{
 const b={...DEFAULT_BINDINGS};assert.equal(assignKey(b,'gas','KeyW'),'ok');assert.equal(boundAction(b,'ArrowUp'),undefined);assert.equal(boundAction(b,'KeyW'),'gas');
 assert.equal(assignKey(b,'brake','KeyW'),'duplicate');assert.equal(b.brake,'ArrowDown');
 assert.equal(assignKey(b,'pause','KeyP'),'ok');assert.equal(boundAction(b,'Space'),undefined);assert.equal(boundAction(b,'KeyP'),'pause');
 for(const code of ['Escape','Tab','Enter','F5','AltLeft','ControlLeft','MetaLeft','Unidentified',''])assert.equal(assignKey(b,'pause',code),'reserved');
 assert.equal(b.pause,'KeyP');Object.assign(b,DEFAULT_BINDINGS);assert.deepEqual(b,DEFAULT_BINDINGS);
});
test('caps use readable labels; common physical letter, numeric and punctuation keys are assignable',()=>{
 assert.equal(keyLabel('Space','Leertaste'),'Leertaste');assert.equal(keyLabel('ArrowLeft'),'←');assert.equal(keyLabel('KeyQ'),'Q');assert.equal(keyLabel('Numpad1'),'Num 1');
 for(const code of ['KeyZ','Digit7','Numpad3','Space','ShiftRight','Comma','BracketLeft'])assert.ok(allowedKey(code));
});
