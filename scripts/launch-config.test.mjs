import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {PROJECTS} from './build-all.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const launch=JSON.parse(read('.vscode/launch.json'));
const byName=new Map(launch.configurations.map(c=>[c.name,c]));
test('every launch and compound has a unique, explicit group/order and valid references',()=>{
 const entries=[...launch.configurations,...launch.compounds];
 assert.equal(new Set(entries.map(c=>c.name)).size,entries.length);
 const positions=new Set();
 for(const entry of entries){
  assert.match(entry.presentation.group,/^\d{2} · /);
  assert.ok(Number.isInteger(entry.presentation.order)&&entry.presentation.order>0);
  const position=entry.presentation.group+':'+entry.presentation.order;
  assert.ok(!positions.has(position),'duplicate group/order: '+position);positions.add(position);
 }
 const inputs=new Set(launch.inputs.map(i=>i.id));
 for(const c of launch.configurations){
  assert.ok(['node','node-terminal'].includes(c.type));assert.equal(c.request,'launch');
  for(const [,id] of JSON.stringify(c).matchAll(/\$\{input:([^}]+)\}/g))assert.ok(inputs.has(id));
 }
 for(const c of launch.compounds){
  assert.equal(c.stopAll,true);for(const name of c.configurations)assert.ok(byName.has(name),'Missing compound target: '+name);
 }
});
test('daily commands are first, with a pinned all-project build and safe local backend launcher',()=>{
 const daily=[...launch.configurations,...launch.compounds].filter(c=>c.presentation.group==='01 · Häufig verwendet').sort((a,b)=>a.presentation.order-b.presentation.order);
 assert.deepEqual(daily.map(c=>c.name),['Build: Alle Projekte','Run: Company Backend','Run: Company + Backend','Run: Games + Backend']);
 assert.match(byName.get('Build: Alle Projekte').command,/node@24\.17\.0.*-- node scripts\/build-all\.mjs$/);
 const backend=byName.get('Run: Company Backend');
 assert.equal(backend.cwd,'${workspaceFolder}/backend');assert.match(backend.command,/npm run dev:local$/);
 const games=byName.get('Run: Games (nur Frontend, Port 4438)');
 assert.match(games.command,/--port 4438/);assert.equal(games.env.PUBLIC_BACKEND_URL,'http://127.0.0.1:4340');
});
test('full build already includes Games and matching static ZIP packaging, without redundant site targets',()=>{
 assert.ok(PROJECTS.includes('games'));assert.ok(PROJECTS.includes('company'));
 const packaging=read('scripts/package-dist.py');
 const packaged=[...packaging.match(/PROJECTS = \(([\s\S]*?)\)/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 assert.deepEqual(packaged,PROJECTS);
 for(const name of ['Build: Timer','Build: Company','Build: Clock','Build & ZIP: Games'])assert.ok(!byName.has(name));
 // These are intentionally separate: MessageDrop's neighboring website and the NullTopic app.
 assert.ok(byName.has('Build: MessageDrop'));assert.ok(byName.has('Build: NullTopic'));
});

test('retired SceneScript has no project directory, build target or packaging entry',()=>{
 assert.equal(existsSync(new URL('../scenescript/',import.meta.url)),false);
 assert.ok(!PROJECTS.includes('scenescript'));
 assert.doesNotMatch(read('scripts/package-dist.py'),/scenescript/i);
 assert.doesNotMatch(JSON.stringify(launch),/scenescript/i);
 assert.doesNotMatch(read('company/src/lib/tool-redirects.ts'),/scenescript/i);
 assert.doesNotMatch(read('company/hosting/tool-redirects.nginx.conf'),/scenescript/i);
});
