import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {portalArtwork} from '../src/lib/portal-artwork.ts';

test('themed vehicle illustrations preserve model paths and inherit portal colours without changing game assets',()=>{
 for(const name of ['jacktools-racer-mark.svg','jacktools-future-bike-mark.svg']){
  const raw=readFileSync(new URL('../public/images/'+name,import.meta.url),'utf8'),themed=portalArtwork(raw);
  assert.notEqual(raw,themed);assert.doesNotMatch(themed,/#[0-9a-f]{6}/i);
  assert.match(themed,/var\(--accent\)/);assert.match(themed,/var\(--surface\)/);
  assert.deepEqual([...themed.matchAll(/\bd="([^"]*)"/g)].map(m=>m[1]),[...raw.matchAll(/\bd="([^"]*)"/g)].map(m=>m[1]));
 }
});
