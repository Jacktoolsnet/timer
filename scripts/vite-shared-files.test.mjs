import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {PROJECTS} from './build-all.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
for(const project of [...PROJECTS,'sound','nulltopic/frontend']){
 test(`${project}: dev server allows shared assets without exposing the whole repository`,async()=>{
  const {default:config}=await import(new URL(`../${project}/astro.config.mjs`,import.meta.url));
  const fs=config.vite.server.fs;
  const paths=fs.allow.map(path=>resolve(path));
  assert.ok(paths.includes(resolve(root,project)));
  assert.ok(paths.includes(resolve(root,'shared')));
  assert.ok(!paths.includes(resolve(root)),'Do not grant access to unrelated backend source');
  assert.notEqual(fs.strict,false);
  assert.equal(fs.deny,undefined,'Preserve Vite defaults that deny secrets and certificates');
 });
}
