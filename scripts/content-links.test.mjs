import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const projects=['company','timer','clock','metronome','stopwatch','breathe','relax','calculator','scenescript','lava','games','sound'];
test('all site layouts import the same shared text-link stylesheet',async()=>{
 for(const project of projects){
  const layout=await readFile(new URL(project+'/src/layouts/Layout.astro',root),'utf8');
  assert.ok(layout.includes("import '../../../shared/content-links.css';"),project);
 }
 const layout=await readFile(new URL('nulltopic/frontend/src/components/Layout.astro',root),'utf8');
 assert.ok(layout.includes("import '../../../../shared/content-links.css';"));
});
test('shared links are underlined without hover and exclude navigation/button anchors',async()=>{
 const css=await readFile(new URL('shared/content-links.css',root),'utf8');
 for(const rule of ['color:var(--accent)','font-weight:650','text-decoration:underline','text-decoration-thickness:1px','text-underline-offset:.2em',':hover',':focus-visible','outline:2px solid var(--accent)','[role=button]','.visitor-document-tile','nav a'])assert.ok(css.includes(rule),rule);
});
