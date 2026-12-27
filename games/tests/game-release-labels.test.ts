import test from 'node:test';
import assert from 'node:assert/strict';
import {invadersCopy} from '../src/lib/invaders-copy.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
import {robbyLegalCopy} from '../src/lib/robby-legal-copy.ts';
import robbyCompany from '../../company/src/lib/robby-company.json' with {type:'json'};
import {invadersBlogCopy} from '../../company/src/lib/invaders-blog.ts';

const prototype=/prototyp|prototipo/i;
for(const lang of ['de','en','es','fr'] as const){
 test(`${lang}: Robby Quest and JackInvaders have no public prototype labels`,()=>{
  for(const content of [robbyCopy[lang],invadersCopy[lang],robbyLegalCopy[lang],robbyCompany[lang]])assert.doesNotMatch(JSON.stringify(content),prototype);
  const blog=invadersBlogCopy[lang];
  // Keep the existing section IDs so bookmarked article anchors remain valid.
  assert.doesNotMatch(JSON.stringify({...blog,sections:blog.sections.map(([,title,...paragraphs])=>[title,...paragraphs])}),prototype);
  assert.ok(robbyCopy[lang].facts.length>0);assert.ok(invadersCopy[lang].play.length>0);
 });
}
