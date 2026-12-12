import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const projects=['company','timer','clock','metronome','stopwatch','breathe','relax','calculator','scenescript','lava','games','sound','nulltopic/frontend'];
const tag='<script is:inline async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057" crossorigin="anonymous"></script>';
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
for(const project of projects){
 test(project+': literal official head script, no custom advertising implementation',()=>{
  const layout=readFileSync(join(root,project,'src',project==='nulltopic/frontend'?'components':'layouts','Layout.astro'),'utf8');
  assert.ok(layout.includes(tag));assert.ok(layout.indexOf(tag)>layout.indexOf('<head>'));assert.ok(layout.indexOf(tag)<layout.indexOf('</head>'));
  assert.ok(layout.includes('import.meta.env.PROD'));
  for(const path of files(join(root,project,'src')).filter(p=>/\.(astro|ts|css)$/.test(p))){
   const source=readFileSync(path,'utf8');
   assert.doesNotMatch(source,/data-ad-placement|adsbygoogle\s*(?:\|\|=|=)|adsbygoogle\.push|setupConsentAd|initializeAdvertising|observeAdStatus|data-consent-ad|data-rank-ad/,path);
  }
 });
}
test('custom shared and per-app ad implementations have been removed',()=>{
 for(const path of ['shared/AdBanner.astro','shared/AdVisibility.astro','shared/AdStyles.astro','shared/ad-status.ts','games/src/lib/rank-ad.ts','games/src/lib/adsense-config.ts','nulltopic/frontend/src/scripts/advertising.ts','nulltopic/frontend/src/components/AdSlot.astro'])assert.equal(existsSync(join(root,path)),false,path);
});
