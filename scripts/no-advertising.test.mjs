import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve(import.meta.dirname,'..');
export const projects=['company','timer','clock','metronome','stopwatch','breathe','relax','calculator','scenescript','lava','games','sound','barcode','nulltopic/frontend'];
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
for(const project of projects){
 test(project+': no advertising code, publisher metadata or retired public assets',()=>{
  for(const name of ['ads.txt','adsense-diagnostic.html'])assert.equal(existsSync(join(root,project,'public',name)),false,project+'/'+name);
  for(const path of files(join(root,project,'src')).filter(p=>/\.(astro|ts|css|json)$/.test(p))){
   assert.doesNotMatch(readFileSync(path,'utf8'),/adsbygoogle|googlesyndication|google-adsense-account|ca-pub-5182500947872057|AdSense|data-ad-placement|adsbygoogle\.push/i,path);
  }
 });
}
test('shared advertising policy component and implementations are gone',()=>{
 for(const path of ['shared/AdvertisingPrivacy.astro','shared/AdBanner.astro','shared/AdVisibility.astro','shared/ad-status.ts','games/src/lib/rank-ad.ts','nulltopic/frontend/src/scripts/advertising.ts'])assert.equal(existsSync(join(root,path)),false,path);
});
test('current privacy and terms no longer describe active or future Google advertising',()=>{
 for(const project of projects){
  for(const path of files(join(root,project,'src')).filter(p=>/Privacy|Terms|legal-copy/.test(p)&&/\.(astro|json)$/.test(p))){
   assert.doesNotMatch(readFileSync(path,'utf8'),/Google Ireland|myadcenter|AdSense|policies\.google\.com\/technologies\/ads|Werbeeinwilligungen verwaltet Google|Google manages required advertising consent/,path);
  }
 }
});
