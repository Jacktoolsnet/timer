import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import sharp from 'sharp';
import {gamePreviews,previewAsset} from '../src/lib/game-previews.ts';

test('responsive previews are real, smaller WebPs with the original aspect ratio',async()=>{
 for(const image of Object.values(gamePreviews)){
  const source=new URL('../public/images/'+image.name+'.png',import.meta.url),original=statSync(source).size;
  for(const width of image.widths){
   const url=new URL('../public'+previewAsset(image.name,width),import.meta.url),buffer=readFileSync(url),metadata=await sharp(buffer).metadata();
   assert.equal(metadata.format,'webp');assert.equal(metadata.width,width);
   assert.ok(Math.abs(width/metadata.height!-image.width/image.height)<.01);
   assert.ok(buffer.length<original*.5,'no oversized preview: '+url.pathname);
   assert.ok(buffer.length<500*1024,'preview has a sensible absolute budget');
  }
 }
});

test('catalogue and descriptions render responsive, accessible, layout-stable previews without JavaScript',()=>{
 const read=(path:string)=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
 const routes={racer:'jacktools-racer',invaders:'jackinvaders',robby:'jacktools-robby-quest',doku:'jackdoku'} as const;
 for(const lang of ['de','en','es','fr'])for(const [game,route] of Object.entries(routes)){
  const image=gamePreviews[game as keyof typeof gamePreviews];
  for(const path of [lang+'/index.html',lang+'/'+route+'-info/index.html']){
   const html=read(path),pictures=[...html.matchAll(/<picture\b[^>]*>(.*?)<\/picture>/gs)].map(match=>match[1]);
   const picture=pictures.find(p=>p.includes('/images/'+image.name+'.png'))!;assert.ok(picture,path+' '+game);
   assert.match(picture,/<source type="image\/webp"/);assert.match(picture,/sizes="[^"]+"/);
   for(const width of image.widths)assert.ok(picture.includes(previewAsset(image.name,width)+' '+width+'w'));
   assert.ok(picture.includes('width="'+image.width+'" height="'+image.height+'"'));
   assert.match(picture,/<img[^>]+alt="[^\"]+"/);
   if(path.endsWith('/index.html')&&!path.includes('-info/')&&game!=='racer')assert.match(picture,/loading="lazy"/);
   else assert.match(picture,/fetchpriority="high"/);
  }
 }
});
