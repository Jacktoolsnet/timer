import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {robbyCopy} from '../src/lib/robby-copy.ts';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy.ts';

const read=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8');
const company=JSON.parse(read('../../company/src/lib/robby-company.json'));
const blog=JSON.parse(read('../../company/src/lib/robby-blog.json'));
for(const [lang,battery,glowing] of [['de','Batterien','leuchtende'],['en','batteries','glowing'],['es','baterías','luminosas'],['fr','batteries','lumineuses']] as const){
 test(`${lang}: all Robby descriptions use glowing energy cells and the same battery explanation`,()=>{
  const c=robbyCopy[lang],section=company[lang].sections.find((s:{id:string})=>s.id==='energiezellen');
  assert.ok(c.cellDescription.includes(battery));assert.ok(c.cellDescription.includes('cyan')||c.cellDescription.includes('cian'));
  assert.ok(c.description.includes(glowing));assert.ok(company[lang].summary.includes(glowing));
  assert.ok(blog[lang].description.includes(glowing));assert.ok(blog[lang].lead.includes(glowing));
  assert.deepEqual(section.paragraphs,[c.cellDescription]);assert.ok(blog[lang].sections[0].includes(c.cellDescription));
  assert.ok(robbyCampaignCopy(lang).bodies[0].toLowerCase().includes(c.hearts.toLowerCase()));
  for(const copy of [c,company[lang],blog[lang]])assert.doesNotMatch(JSON.stringify(copy),/Energieherz|energy hearts|corazones de energía|cœurs d’énergie/i);
 });
}
test('catalogue, SEO, guide and detailed info render the shared localized descriptions',()=>{
 const catalogue=read('../src/components/Catalog.astro'),page=read('../src/pages/[lang]/jacktools-robby-quest.astro'),info=read('../src/pages/[lang]/jacktools-robby-quest-info.astro'),guide=read('../src/components/RobbyGuide.astro'),docs=read('../src/components/RobbyDocument.astro');
 assert.ok(catalogue.includes('{robby.description}'));
 for(const source of [page,info,docs])assert.ok(source.includes('description={c.description}'));
 for(const source of [info,guide])assert.ok(source.includes('{c.cellDescription}'));
 // A workshop-heart chapter name is a metaphor, not the removed collectible.
 assert.equal(robbyCampaignCopy('de').chapters.at(-1),'Das Herz der Werkstatt');
});
