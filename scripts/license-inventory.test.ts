import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {licenseInventory,licenseProjects,type LicenseProject} from '../shared/license-inventory.ts';

test('all project inventories use installed locked versions, safe public links and original notices',async()=>{
 for(const project of licenseProjects){
  const inventory=await licenseInventory(project);
  assert.ok(inventory.packages.length>50,project);
  assert.equal(new Set(inventory.packages.map(p=>p.name+'@'+p.version)).size,inventory.packages.length);
  for(const pkg of inventory.packages){
   assert.ok(pkg.license);assert.equal(new URL(pkg.url).protocol,'https:');
   for(const notice of pkg.texts){assert.ok(notice.text.length>20);assert.ok(!notice.file.includes('.env'));}
  }
  assert.equal(await licenseInventory(project),inventory,'build-time caching');
 }
});
test('backend runtime packages and manually credited star data/fonts are present',async()=>{
 const backend=await licenseInventory('backend');
 for(const name of ['express','pg','pgpass','pg-types','nodemailer']){const pkg=backend.packages.find(p=>p.name===name);assert.ok(pkg,name);assert.ok(pkg.texts.length,name);}
 assert.ok((await licenseInventory('clock')).assets.some(a=>a.name==='stars.txt'&&a.text.includes('Olaf Frohn')));
 const assets=(await licenseInventory('scenescript')).assets;
 assert.ok(assets.some(a=>a.name==='Allura-OFL.txt'));assert.ok(assets.some(a=>a.name==='MountainsOfChristmas-LICENSE.txt'));
 assert.ok(assets.some(a=>a.name==='Font sources'));
});
test('supplemental upstream snapshots have verified checksums and pinned versions',async()=>{
 const sources=JSON.parse(await readFile(new URL('../shared/license-notices/sources.json',import.meta.url),'utf8'));
 const versions=JSON.parse(await readFile(new URL('../shared/license-notices/packages.json',import.meta.url),'utf8'));
 assert.ok(Object.keys(versions).length>10);
 for(const source of Object.values(sources) as {file:string;source:string;sha256:string}[]){
  assert.equal(new URL(source.source).protocol,'https:');
  const text=await readFile(new URL('../shared/license-notices/'+source.file,import.meta.url));
  assert.equal(createHash('sha256').update(text).digest('hex'),source.sha256);
 }
 for(const [key,notices] of Object.entries(versions)){assert.match(key,/@\d/);for(const notice of notices as string[])assert.ok(sources[notice]);}
});
test('unknown project names cannot read arbitrary files',()=>{
 assert.throws(()=>licenseInventory('../backend/.env' as LicenseProject),/Unknown/);
});
test('barcode frontend and backend include bwip-js and the bundled BWIPP notice',async()=>{
 for(const project of ['barcode','backend'] as const){
  const pkg=(await licenseInventory(project)).packages.find(pkg=>pkg.name==='bwip-js');assert.ok(pkg);
  assert.ok(pkg.texts.some(file=>file.text.includes('Mark Warren')));
  assert.ok(pkg.texts.some(file=>file.text.includes('Terry Burton')));
 }
});
