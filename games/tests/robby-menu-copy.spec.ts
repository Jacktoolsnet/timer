import {test,expect} from './fixtures';
import {robbyCopy} from '../src/lib/robby-copy';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/src/lib/robby-scene.ts*',r=>r.fulfill({contentType:'text/javascript',body:'export function createRobbyScene(){return {draw(){},dispose(){},robotSize:{x:.6,y:.7},renderer:{setAnimationLoop(){}}};}'}));
 await page.route('**/src/scripts/robby.ts*',async r=>{const response=await r.fetch(),source=await response.text();await r.fulfill({response,body:source+`\nglobalThis.robbyMenuCopyTest=kind=>menu(kind,true,false,false);\n`});});
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({json:new URL(r.request().url()).pathname.endsWith('/overview/')?{levels:Array.from({length:100},(_,level)=>({level,entries:[]}))}:{entries:[],ownRun:null}}));
});

test('Robby menu keeps only its brand and level context, with play buttons left and leaderboard access right',async({page},info)=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.setViewportSize({width:info.project.name==='desktop'?1024:390,height:info.project.name==='desktop'?600:844});
  await page.goto('/'+lang+'/jacktools-robby-quest/');await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready');
  await expect(page.locator('#robby-title')).toBeHidden();await expect(page.locator('#robby-body')).toBeHidden();await expect(page.locator('.robby-menu [data-game-start-notice]')).toHaveCount(0);
  await expect(page.locator('.robby-menu-brand')).toBeVisible();await expect(page.locator('#robby-level-title')).toBeVisible();await expect(page.locator('.robby-menu')).toHaveAccessibleName(robbyCopy[lang].ready);await expect(page.locator('.robby-menu')).not.toHaveAttribute('aria-describedby');
  await expect(page.locator('.robby-menu-controls #robby-review')).toBeVisible();
  for(const viewport of [{width:320,height:844},{width:390,height:844},{width:1024,height:600},{width:1440,height:1000}]){
   await page.setViewportSize(viewport);
   const play=(await page.locator('.robby-menu-controls').boundingBox())!,ranking=(await page.locator('.robby-menu-extras').boundingBox())!;
   if(viewport.width>=900){
    expect(ranking.x).toBeGreaterThanOrEqual(play.x+play.width);expect(Math.abs(play.y-ranking.y)).toBeLessThan(1);
    expect(await page.locator('.robby-menu').evaluate(el=>{const b=el.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1;})).toBe(true);
   }else expect(ranking.y).toBeGreaterThanOrEqual(play.y+play.height);
   expect(await page.locator('.robby-menu').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.setViewportSize({width:info.project.name==='desktop'?1024:390,height:info.project.name==='desktop'?600:844});
  await page.evaluate(()=>(window as any).robbyMenuCopyTest('paused'));await expect(page.locator('#robby-title')).toBeHidden();await expect(page.locator('#robby-body')).toBeHidden();await expect(page.locator('#robby-start')).toBeFocused();
  if(lang==='de'){
   if(info.project.name==='desktop'&&await page.evaluate(()=>document.fullscreenEnabled)){
    await page.locator('.robby-hud .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
    expect(await page.locator('.robby-menu').evaluate(el=>{const b=el.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1;})).toBe(true);await page.locator('.robby-hud .robby-fullscreen').click();
   }
   await page.screenshot({path:info.outputPath('robby-compact-pause-columns.png')});
  }
  await page.locator('.robby-menu-extras [data-robby-board-open]').click();await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('#robby-board-back').click();await expect(page.locator('.robby-menu')).toBeVisible();await expect(page.locator('.robby-menu-extras [data-robby-board-open]')).toBeFocused();
 }
});

test('Robby still shows restart confirmations, failure explanations and completed-level results',async({page})=>{
 await page.goto('/de/jacktools-robby-quest/');await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready');
 for(const state of ['restart','lost','blocked','won','error']){
  await page.evaluate(state=>(window as any).robbyMenuCopyTest(state),state);await expect(page.locator('#robby-title')).toBeVisible();await expect(page.locator('#robby-body')).toBeVisible();await expect(page.locator('.robby-menu')).toHaveAttribute('aria-describedby','robby-body');
  if(state==='restart')await expect(page.locator('#robby-cancel')).toBeVisible();
  if(state==='won')await expect(page.locator('#robby-result')).toBeVisible();
 }
});
