import test from 'node:test';
import assert from 'node:assert/strict';
import {DOKU_TRANSPARENCY_MAX,transparencyPreference} from '../src/lib/jackdoku-view.ts';

test('transparency defaults to opaque for old or invalid preferences',()=>{
 for(const value of [undefined,null,[],0,'50',{}, {transparency:'50'},{transparency:NaN},{transparency:Infinity},{transparency:null}])assert.equal(transparencyPreference(value),0);
});
test('transparency is bounded and rounded to the native slider steps',()=>{
 assert.equal(DOKU_TRANSPARENCY_MAX,70);
 for(const [input,expected] of [[-20,0],[0,0],[26,25],[28,30],[50,50],[70,70],[100,70]])assert.equal(transparencyPreference({transparency:input}),expected);
});
