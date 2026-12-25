import {test,expect} from '@playwright/test';
import {useRobbyPrototype} from './robby-prototype-browser';
/** The fixture adapter must not silently turn old mechanic regressions into intro tests. */
test('archived browser workshops retain bomb, belt, fragile and switch mechanics without changing production maps',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Module-level fixture adapter does not depend on touch input');
 await page.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await useRobbyPrototype(page);await page.goto('/de/');
 const result=await page.evaluate(async()=>{
  const enginePath='/src/lib/robby-engine.ts',copyPath='/src/lib/robby-campaign-copy.ts';
  const engine=await import(enginePath),copy=await import(copyPath);
  return {bombs:engine.newRobby(engine.robbyLevelRows(1)).objects.filter((o:{kind:string})=>o.kind==='bomb').length,
   belts:engine.newRobby(engine.robbyLevelRows(5)).tiles.filter((t:string)=>t.startsWith('belt-')).length,
   fragile:engine.newRobby(engine.robbyLevelRows(7)).floors.length,
   switches:engine.newRobby(engine.robbyLevelRows(9)).circuits[0].switches.length,
   portals:engine.newRobby(engine.robbyLevelRows(11)).portals.length,
   barriers:engine.newRobby(engine.robbyLevelRows(14)).barriers.length,
   magnets:engine.newRobby(engine.robbyLevelRows(16)).magnets.length,
   mowers:engine.newRobby(engine.robbyLevelRows(18)).mowers.length,
   flowers:engine.newRobby(engine.robbyLevelRows(19)).flowers.length,
   mushrooms:engine.newRobby(engine.robbyLevelRows(20)).flowers.length,
   seeds:engine.newRobby(engine.robbyLevelRows(21)).flowers.length,
   groups:engine.newRobby(engine.robbyLevelRows(22)).flowers.length,
   golden:engine.newRobby(engine.robbyLevelRows(23)).flowers.some((f:{kind:string})=>f.kind==='gold'),
   title:copy.robbyCampaignCopy('de').titles[2]};
 });
 expect(result).toEqual({bombs:1,belts:7,fragile:3,switches:1,portals:1,barriers:2,magnets:1,mowers:1,flowers:6,mushrooms:3,seeds:4,groups:6,golden:true,title:'Die Druckwerkstatt'});
});
