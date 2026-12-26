import test from 'node:test';
import assert from 'node:assert/strict';
import {robbyGuideCopy,ROBBY_GUIDE_TOPICS} from '../src/lib/robby-guide-copy.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
import {robbyBoardCopy} from '../src/lib/robby-board-copy.ts';
import {ROBBY_TICK,ROBBY_BELT_TICKS,ROBBY_FRAGILE_TICKS,ROBBY_BARRIER_CLOSED_TICKS,ROBBY_BARRIER_OPEN_TICKS,ROBBY_BARRIER_WARN_TICKS,ROBBY_MOWER_TICKS} from '../src/lib/robby-engine.ts';
import {ROBBY_FLOWER_BUD_TICKS,ROBBY_FLOWER_BLOOM_TICKS,ROBBY_FLOWER_WILT_TICKS} from '../src/lib/robby-flowers.ts';

for(const lang of ['de','en','es','fr'] as const){
 test(`${lang}: guide covers every current mechanic and uses current simulation timings`,()=>{
  const g=robbyGuideCopy[lang],seconds=(ticks:number)=>new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(ticks*ROBBY_TICK);
  assert.deepEqual(Object.keys(g.sections),[...ROBBY_GUIDE_TOPICS]);
  for(const section of Object.values(g.sections)){
   assert.ok(section.title.length>0);assert.ok(section.items.length>=2);
   assert.ok(section.items.every(item=>item.length>40));
  }
  for(const [topic,ticks] of [
   ['transport',ROBBY_BELT_TICKS],['hazards',ROBBY_FRAGILE_TICKS],['barriers',ROBBY_BARRIER_CLOSED_TICKS],['barriers',ROBBY_BARRIER_OPEN_TICKS],['barriers',ROBBY_BARRIER_WARN_TICKS],['mowers',ROBBY_MOWER_TICKS],['bonuses',ROBBY_FLOWER_BUD_TICKS],['bonuses',ROBBY_FLOWER_BLOOM_TICKS],['bonuses',ROBBY_FLOWER_WILT_TICKS],
  ] as const)assert.ok(g.sections[topic].items.join(' ').includes(seconds(ticks)),`${topic}: ${seconds(ticks)}`);
  assert.ok(g.campaignBody.includes('{levels}')&&g.campaignBody.includes('{chapters}')&&g.campaignBody.includes('{size}'));
  assert.ok(!robbyBoardCopy(lang).publicationHelp.includes(robbyCopy[lang].help));
 });
}
