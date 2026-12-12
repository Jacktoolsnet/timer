import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PROJECTS} from './build-all.mjs';

const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const baseline=read('company/package.json');
for(const project of [...PROJECTS,'sound','nulltopic/frontend']){
 test(`${project}: Astro and astro check match the common versions and lockfile`,()=>{
  const manifest=read(project+'/package.json');
  const workspace=project==='nulltopic/frontend';
  const lock=read((workspace?'nulltopic':project)+'/package-lock.json');
  const lockedManifest=lock.packages[workspace?'frontend':''];
  const root=workspace?read('nulltopic/package.json'):manifest;
  for(const [name,version] of [['@astrojs/language-server','2.17.3'],['@astrojs/astro2tsx','0.1.4']]){
   assert.equal(root.overrides[name],version,'Keep the working Astro typechecker toolchain');
   const entries=Object.entries(lock.packages).filter(([path])=>path.endsWith('node_modules/'+name));
   assert.ok(entries.length>0);
   for(const [,entry] of entries)assert.equal(entry.version,version);
  }
  for(const [section,name] of [['dependencies','astro'],['devDependencies','@astrojs/check']]){
   const version=baseline[section][name];
   assert.match(version,/^\^\d+\.\d+\.\d+$/,'Use a stable release range');
   assert.equal(manifest[section][name],version,'Consistent manifest versions');
   assert.equal(lockedManifest[section][name],version,'Manifest and lockfile agree');
   const installed=lock.packages['node_modules/'+name]??lock.packages['frontend/node_modules/'+name];
   assert.equal(installed.version,version.slice(1),'Lockfile resolves the intended upgrade');
  }
 });
}
