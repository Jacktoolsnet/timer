import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {DOKU_BACKGROUNDS,backgroundPreferences,backgroundAsset,backgroundName,dokuBackground} from '../src/lib/jackdoku-backgrounds.ts';

test('twelve distinct backgrounds have complete names, suitable effects and local assets',()=>{
 assert.equal(DOKU_BACKGROUNDS.length,12);assert.equal(new Set(DOKU_BACKGROUNDS.map(bg=>bg.id)).size,12);
 for(const bg of DOKU_BACKGROUNDS){
  assert.match(bg.id,/^[a-z-]+$/);assert.match(bg.accent,/^#[a-f0-9]{6}$/);
  assert.ok(['mist','motes','shimmer','stars','petals','rain','fireflies'].includes(bg.effect));
  assert.deepEqual(Object.keys(bg.names).sort(),['de','en','es','fr']);
  for(const name of Object.values(bg.names))assert.ok(name.length>3);
  for(const variant of ['full','mobile','thumb'] as const){
   const path=backgroundAsset(bg.id,variant);assert.ok(path.startsWith('/images/jackdoku/backgrounds/'));
   const file=new URL('../public'+path,import.meta.url),bytes=readFileSync(file);
   assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
   assert.ok(statSync(file).size<(variant==='full'?400000:variant==='mobile'?180000:35000));
  }
 }
});

test('old, corrupt and malicious preferences never introduce an arbitrary image URL',()=>{
 for(const value of [undefined,null,7,'bamboo',[],{background:'https://example.com/image.jpg'},{background:'../../private'},{background:'constructor'},{background:'BAMBOO'}])assert.deepEqual(backgroundPreferences(value),{background:'none',backgroundMotion:true});
 assert.deepEqual(backgroundPreferences({mode:'colors',sound:false}),{background:'none',backgroundMotion:true});
 assert.deepEqual(backgroundPreferences({background:'bamboo',backgroundMotion:false}),{background:'bamboo',backgroundMotion:false});
 assert.deepEqual(backgroundPreferences({background:'zen-garden',backgroundMotion:'false'}),{background:'zen-garden',backgroundMotion:true});
 assert.equal(dokuBackground('none'),undefined);assert.equal(dokuBackground('rain-window')!.effect,'rain');
 assert.equal(backgroundName('none','de','Ohne Hintergrund'),'Ohne Hintergrund');assert.equal(backgroundName('bamboo','fr','Sans'),'Forêt de bambous');
});

test('the twelve original image prompts are kept with the project',()=>{
 const prompts=JSON.parse(readFileSync(new URL('../design/jackdoku/background-prompts.json',import.meta.url),'utf8'));
 assert.match(prompts.method,/Built-in image_gen/);assert.match(prompts.commonPrompt,/no grid/);
 assert.deepEqual(prompts.motifs.map((item:{id:string})=>item.id),DOKU_BACKGROUNDS.map(bg=>bg.id));
 for(const motif of prompts.motifs)assert.ok(motif.scene.length>100);
});
