import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROJECTS} from './build-all.mjs';

const expected='google.com, pub-5182500947872057, DIRECT, f08c47fec0942fa0\n';
for(const project of [...PROJECTS,'sound','nulltopic/frontend']){
 test(`${project}: public ads.txt contains the same authorized publisher`,()=>{
  const content=readFileSync(new URL(`../${project}/public/ads.txt`,import.meta.url),'utf8');
  assert.equal(content,expected);
 });
}
