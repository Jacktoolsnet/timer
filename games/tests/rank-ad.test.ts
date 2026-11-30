import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hasRankAdConsent,type AdConsentData} from '../src/lib/rank-ad.ts';
const granted:AdConsentData={cmpStatus:'loaded',eventStatus:'useractioncomplete',tcString:'cmp-generated',vendor:{consents:{755:true}},purpose:{consents:{1:true,3:true,4:true}}};
test('rank advertising fails closed without explicit Google and purposes consent',()=>{
 assert.equal(hasRankAdConsent(granted,true),true);
 assert.equal(hasRankAdConsent({...granted,eventStatus:'tcloaded'},true),true);
 for(const data of [undefined,{}, {...granted,cmpStatus:'error'},{...granted,eventStatus:'cmpuishown'},{...granted,tcString:''},{...granted,vendor:{consents:{755:false}}},...[1,3,4].map(id=>({...granted,purpose:{consents:{...granted.purpose!.consents,[id]:false}}}))])assert.equal(hasRankAdConsent(data,true),false);
 assert.equal(hasRankAdConsent(granted,false),false);
});
