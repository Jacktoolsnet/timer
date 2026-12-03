import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adState,observeAdStatus} from '../shared/ad-status.ts';

test('only confirmed no-fill is empty; optimized replacement content stays visible',()=>{
 for(const [status,state] of [[null,'pending'],['unknown','pending'],['filled','filled'],['unfilled','empty'],['unfill-optimized','optimized']])assert.equal(adState(status),state);
});

test('delivery observer synchronizes immediately and disconnects without requests or timers',()=>{
 const previous=globalThis.MutationObserver;
 let callback,disconnected=false,observed;
 globalThis.MutationObserver=class {
  constructor(fn){callback=fn;}
  observe(slot,options){observed={slot,options};}
  disconnect(){disconnected=true;}
 };
 try{
  let status=null;const states=[];const slot={getAttribute:name=>{assert.equal(name,'data-ad-status');return status;}};
  const dispose=observeAdStatus(slot,state=>states.push(state));
  assert.deepEqual(states,['pending']);
  assert.deepEqual(observed.options,{attributes:true,attributeFilter:['data-ad-status']});
  for(const value of ['unfilled','unfill-optimized','filled',null]){status=value;callback();}
  assert.deepEqual(states,['pending','empty','optimized','filled','pending']);
  dispose();assert.equal(disconnected,true);
 }finally{if(previous===undefined)delete globalThis.MutationObserver;else globalThis.MutationObserver=previous;}
});
