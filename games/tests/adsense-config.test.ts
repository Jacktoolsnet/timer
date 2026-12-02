import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adsensePlacement,DEFAULT_ADSENSE_SLOT} from '../src/lib/adsense-config.ts';
test('production ads are active without env provisioning, dev remains offline',()=>{
 for(const rank of [false,true]){
  assert.deepEqual(adsensePlacement({},true,rank),{enabled:true,slot:DEFAULT_ADSENSE_SLOT});
  assert.equal(adsensePlacement({},false,rank).enabled,false);
 }
 assert.equal(adsensePlacement({PUBLIC_ADSENSE_ENABLED:'true'},false).enabled,false);
});
test('placement switches and slot overrides are independent and fail closed for bad IDs',()=>{
 assert.equal(adsensePlacement({PUBLIC_ADSENSE_ENABLED:'false'},true).enabled,false);
 assert.equal(adsensePlacement({PUBLIC_ADSENSE_ENABLED:'false'},true,true).enabled,true);
 assert.equal(adsensePlacement({PUBLIC_RANK_ADSENSE_ENABLED:'false'},true,true).enabled,false);
 for(const slot of ['', 'not-a-slot','123"bad'])assert.equal(adsensePlacement({PUBLIC_ADSENSE_SLOT:slot},true).enabled,false);
 assert.deepEqual(adsensePlacement({PUBLIC_RANK_ADSENSE_SLOT:'9876543210'},true,true),{enabled:true,slot:'9876543210'});
});
