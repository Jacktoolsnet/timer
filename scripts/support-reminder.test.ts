import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ACTIVITY_WRITE_MS,VISIT_IDLE_MS,readSupportState,visitActivity,pendingSupportMilestone,freshSupportState,type VisitState} from '../shared/support-reminder-state.ts';
import {supportReminderCopy} from '../shared/support-reminder-copy.ts';
const now=new Date(2026,6,1,12).getTime();
const state=(visits:number,shown=0):VisitState=>({...freshSupportState(now),visits,shown,lastActivity:now-VISIT_IDLE_MS});

test('99 to 100 creates a pending threshold, not an already displayed reminder',()=>{
 const next=visitActivity(state(99),now);assert.equal(next.disabled,false);if(next.disabled)return;
 assert.equal(next.visits,100);assert.equal(next.shown,0);assert.equal(pendingSupportMilestone(next),100);
});
test('reloads, internal navigation and sequential tabs reuse the current visit',()=>{
 let current=visitActivity(state(99),now);
 for(let i=1;i<=15;i++)current=visitActivity(readSupportState(JSON.stringify(current),now+i*1000),now+i*1000);
 assert.ok(!current.disabled);assert.equal(current.visits,100);
});
test('activity keeps a visit alive; an exact 30-minute idle gap starts another',()=>{
 let current=visitActivity(state(1),now);assert.ok(!current.disabled);assert.equal(current.visits,2);
 current=visitActivity(current,now+VISIT_IDLE_MS-1);assert.ok(!current.disabled);assert.equal(current.visits,2);
 current=visitActivity(current,now+2*VISIT_IDLE_MS-1);assert.ok(!current.disabled);assert.equal(current.visits,3);
 assert.ok(ACTIVITY_WRITE_MS>=30000);
});
test('marking actual visibility prevents a reload repeat and allows 200 later',()=>{
 const current={...state(100),shown:100,lastActivity:now};assert.equal(pendingSupportMilestone(readSupportState(JSON.stringify(current),now)),0);
 assert.equal(pendingSupportMilestone({...current,visits:199}),0);assert.equal(pendingSupportMilestone({...current,visits:200}),200);
});
test('a deferred reminder remains pending, with only the latest threshold, never a queue',()=>{
 assert.equal(pendingSupportMilestone(state(199)),100);assert.equal(pendingSupportMilestone(state(350,100)),300);
});
test('the local calendar year resets visits and drops unshown thresholds',()=>{
 const lastDay=new Date(2026,11,31,23,59).getTime(),newYear=new Date(2027,0,1,0,1).getTime();
 const old={...state(199),year:2026,lastActivity:lastDay};
 const fresh=visitActivity(readSupportState(JSON.stringify(old),newYear),newYear);assert.ok(!fresh.disabled);
 assert.equal(fresh.year,2027);assert.equal(fresh.visits,1);assert.equal(fresh.shown,0);assert.equal(pendingSupportMilestone(fresh),0);
});
test('opt-out is minimal, survives the year change and stops activity counting',()=>{
 const optedOut={version:1,disabled:true} as const;
 for(const at of [now,now+400*86400000]){
  const current=visitActivity(readSupportState(JSON.stringify(optedOut),at),at);
  assert.deepEqual(current,optedOut);assert.equal(pendingSupportMilestone(current),0);
 }
});
test('invalid, future-dated or incompatible storage never inherits a milestone',()=>{
 for(const raw of [null,'','{','[]','null',JSON.stringify({...state(100),version:9}),JSON.stringify({...state(100),visits:-1}),JSON.stringify({...state(100),visits:100.5}),JSON.stringify({...state(100),shown:101}),JSON.stringify({...state(100),shown:200}),JSON.stringify({...state(100),lastActivity:now+1})]){
  const current=visitActivity(readSupportState(raw,now),now);assert.ok(!current.disabled);assert.equal(current.visits,1);assert.equal(pendingSupportMilestone(current),0);
 }
});
test('all four translations use no visible visit count, no pressure or donor claims',()=>{
 assert.deepEqual(Object.keys(supportReminderCopy).sort(),['de','en','es','fr']);
 for(const copy of Object.values(supportReminderCopy))for(const value of Object.values(copy)){assert.ok(value.length>3);assert.doesNotMatch(value,/visitCount|\{\w+\}|\d/);}
});
test('all ten tools, Company and Games share the implementation, not separate counters or providers',()=>{
 for(const project of 'company timer clock metronome stopwatch breathe relax calculator lava games barcode sound'.split(' ')){
  const layout=readFileSync(new URL(`../${project}/src/layouts/Layout.astro`,import.meta.url),'utf8');
  assert.match(layout,/import SupportReminder from '\.\.\/\.\.\/\.\.\/shared\/SupportReminder.astro'/);
  assert.equal((layout.match(/<SupportReminder /g)||[]).length,1);assert.ok(layout.includes(`project="${project}"`));
 }
 const runtime=readFileSync(new URL('../shared/support-reminder.ts',import.meta.url),'utf8');
 assert.doesNotMatch(runtime,/fetch\(|sendBeacon|XMLHttpRequest|document\.cookie|sessionStorage/);
 assert.match(runtime,/navigator\.locks\.request/);assert.match(runtime,/storage-enabled/);assert.match(runtime,/preferences-cleared/);
 assert.match(runtime,/data-game-result-support/);assert.match(runtime,/requestAnimationFrame/);
});
