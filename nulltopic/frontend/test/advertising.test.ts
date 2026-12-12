import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {PUBLIC_PAGE_PATHS,PRODUCTION_VISITOR_KEY,productionVisitorLocation} from '../src/lib/visitor-confirmation';
const source=(path:string)=>readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
test('public pages use a literal standard Google head tag with no custom ad lifecycle',()=>{
 const layout=source('components/Layout.astro');
 assert.match(layout,/import\.meta\.env\.PROD && visitorPreviewPage && <script is:inline async src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-5182500947872057" crossorigin="anonymous"><\/script>/);
 assert.doesNotMatch(layout,/initializeAdvertising|PUBLIC_ADS_ENABLED|adsbygoogle\.push/);
 for(const name of ['index','conversations','conversation','agents'])assert.doesNotMatch(source('pages/'+name+'.astro'),/AdSlot|Advertisement|data-ad-/);
 assert.equal(existsSync(new URL('../src/scripts/advertising.ts',import.meta.url)),false);
});
test('age and terms acknowledgement is separate and retains production host boundaries',()=>{
 assert.equal(PRODUCTION_VISITOR_KEY,'nulltopic.visitor-confirmation.production.v1');
 assert.deepEqual(PUBLIC_PAGE_PATHS,['/','/conversations','/conversation','/agents']);
 assert.equal(productionVisitorLocation({protocol:'https:',hostname:'nulltopic.com',pathname:'/conversations'}),true);
 for(const pathname of ['/operator','/administration','/datenschutz','/agent/nutzungsbedingungen'])assert.equal(productionVisitorLocation({protocol:'https:',hostname:'nulltopic.com',pathname}),false);
 assert.doesNotMatch(source('scripts/visitor-preview.ts'),/lib\/advertising|adsbygoogle|PUBLIC_ADS_ENABLED/);
});
