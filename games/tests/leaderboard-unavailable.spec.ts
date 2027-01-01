import {showCatalogRankings} from './catalog-view';
import {test,expect,type Page} from './fixtures';
import {leaderboardCopy} from '../src/lib/leaderboard-copy';
import {ROBBY_LEVEL_COUNT} from '../src/lib/robby-expansion-levels';

const removedControls='#race-board-retry,#invaders-board-retry,#robby-board-retry,#robby-board-overview-retry,#robby-board-refresh,[data-catalog-retry]';
const racerEntry={rank:1,points:800,distanceMm:1000000,checkpoints:1,elapsedMs:40000,isOwn:false};
const robbyEntry={rank:1,points:800,steps:8,elapsedMs:1620,isOwn:false};
const invadersEntry={rank:1,points:800,wave:1,kills:8,elapsedMs:40000,isOwn:false};

async function acknowledgeNotices(page:Page){
 const dialog=page.locator('dialog[data-confirmation-game]');
 if(await dialog.isVisible()){
  await dialog.locator('[data-confirmation=privacy]').check();await dialog.locator('[data-confirmation=terms]').check();
  await dialog.locator('[type=submit]').click();await expect(dialog).toBeHidden();
 }
}

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // Keep the real circuit controller and the first WebGL frame, but avoid
 // redrawing a whole circuit for ranking-only assertions on software GPUs.
 await page.route('**/src/lib/circuit-scene.ts*',async route=>{
  const response=await route.fetch(),code=await response.text();
  const replacement=code.replace(/return\s*\{\s*draw,\s*dispose,\s*renderer,\s*get dirty\(\)\s*\{\s*return dirty;?\s*\}\s*\};?/,
   'let firstRankingFrame=true; return {draw(...args){if(firstRankingFrame){firstRankingFrame=false;draw(...args);}},dispose,renderer,get dirty(){return false;}};');
  expect(replacement).not.toBe(code);await route.fulfill({response,body:replacement});
 });
});

for(const lang of ['de','en','es','fr'] as const)test(lang+': every catalogue leaderboard shows only an unavailable notice and still supports filters',async({page})=>{
 const errors:string[]=[],requests:string[]=[];let state:'failed'|'empty'|'values'='failed';
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/**',r=>{
  expect(r.request().method()).toBe('GET');requests.push(r.request().url());
  if(state==='failed')return lang==='es'||lang==='fr'?r.abort('failed'):r.fulfill({status:503,json:{error:'unavailable'}});
  const entry=r.request().url().includes('/robby/')?robbyEntry:r.request().url().includes('/invaders/')?invadersEntry:racerEntry;
  return r.fulfill({json:{entries:state==='values'?[entry]:[],ownRun:null}});
 });
 await page.goto('/'+lang+'/');await showCatalogRankings(page);const boards=page.locator('[data-catalog-board]');await expect(boards).toHaveCount(3);
 for(const board of await boards.all()){
  await expect(board.locator('[data-catalog-status]')).toHaveText(leaderboardCopy[lang].leaderboardError);
  await expect(board.locator('[data-catalog-status]')).toHaveAttribute('role','status');
  await expect(board.locator('[data-leaderboard-empty]')).toBeHidden();await expect(board.locator('[data-catalog-table]')).toBeHidden();
  await expect(board).not.toHaveAttribute('aria-busy','true');await expect(board.locator('.results-loader')).toHaveCSS('opacity','0');
 }
 await expect(page.locator(removedControls)).toHaveCount(0);
 const requestCount=requests.length;await page.waitForTimeout(300);expect(requests).toHaveLength(requestCount);
 state='empty';for(const board of await boards.all())await board.locator('[data-catalog-period=week]').click();
 for(const board of await boards.all()){await expect(board.locator('[data-leaderboard-empty]')).toBeVisible();await expect(board.locator('[data-catalog-status]')).toBeEmpty();}
 state='values';for(const board of await boards.all())await board.locator('[data-catalog-period=all]').click();
 for(const board of await boards.all()){await expect(board.locator('tbody tr')).toHaveCount(1);await expect(board.locator('[data-leaderboard-empty]')).toBeHidden();}
 expect(errors).toEqual([]);
});

for(const game of [
 {route:'jacktools-racer',shell:'#race-shell',board:'#race-leaderboard',status:'#race-board-status',period:'[data-board-period=week]',rows:'#race-board-rows tr',entry:racerEntry},
 {route:'jacktools-racer-circuit',shell:'#circuit-shell',board:'#circuit-board',status:'#circuit-board-status',period:'[data-period=today]',rows:'#circuit-board-list li',entry:racerEntry},
 {route:'jacktools-racer-speedway',shell:'#circuit-shell',board:'#circuit-board',status:'#circuit-board-status',period:'[data-period=today]',rows:'#circuit-board-list li',entry:racerEntry},
 {route:'jackinvaders',shell:'#classic-shell',board:'#invaders-leaderboard',status:'#invaders-board-status',period:'[data-board-period=week]',rows:'#invaders-board-rows tr',entry:invadersEntry},
])test(game.route+': failed menu rankings stay informational without reload controls',async({page})=>{
 test.setTimeout(90000);const errors:string[]=[],requests:string[]=[];let failed=true;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/**',r=>{
  requests.push(r.request().url());return r.fulfill(failed?{status:503,json:{error:'unavailable'}}:{json:{entries:[game.entry],ownRun:null}});
 });
 await page.goto('/de/'+game.route+'/');await expect(page.locator(game.shell)).toHaveAttribute('data-state','ready',{timeout:45000});await acknowledgeNotices(page);
 const board=page.locator(game.board);if(!(await board.evaluate(el=>(el as HTMLDetailsElement).open)))await board.locator('summary').click();
 await expect(page.locator(game.status)).toHaveText(leaderboardCopy.de.leaderboardError);
 await expect(board.locator('[data-leaderboard-empty]')).toBeHidden();await expect(page.locator(game.rows)).toHaveCount(0);
 await expect(page.locator(removedControls)).toHaveCount(0);await expect(board.locator('.results-loader')).toHaveCSS('opacity','0');
 const requestCount=requests.length;await page.waitForTimeout(300);expect(requests).toHaveLength(requestCount);
 failed=false;await board.locator(game.period).click();await expect(page.locator(game.rows)).toHaveCount(1);await expect(page.locator(game.status)).toBeEmpty();
 await expect(page.locator(game.shell)).toHaveAttribute('data-state','ready');expect(errors).toEqual([]);
});

test('Robby overview and level rankings show unavailable notices without refresh or retry buttons',async({page},info)=>{
 test.setTimeout(90000);const errors:string[]=[],requests:string[]=[];let failOverview=true,failLevel=true;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/robby/**',r=>{
  requests.push(r.request().url());
  if(r.request().url().includes('/overview/'))return r.fulfill(failOverview?{status:503,json:{error:'unavailable'}}:{json:{levels:Array.from({length:ROBBY_LEVEL_COUNT},(_,level)=>({level,entries:[]}))}});
  return r.fulfill(failLevel?{status:503,json:{error:'unavailable'}}:{json:{entries:[robbyEntry],ownRun:null}});
 });
 await page.goto('/de/jacktools-robby-quest/');await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await acknowledgeNotices(page);
 await page.locator('.robby-menu [data-robby-board-open]').click();
 await expect(page.locator('#robby-board-overview-status')).toHaveText(leaderboardCopy.de.leaderboardError);
 await expect(page.locator('#robby-board-trail')).toBeHidden();await expect(page.locator('#robby-board-overview .results-spinner')).toBeHidden();
 await expect(page.locator('#robby-board-overview')).not.toHaveAttribute('aria-busy','true');await expect(page.locator(removedControls)).toHaveCount(0);
 const requestCount=requests.length;await page.waitForTimeout(300);expect(requests).toHaveLength(requestCount);
 failOverview=false;await page.locator('[data-robby-period=week]').click();await expect(page.locator('#robby-board-trail')).toBeVisible();
 await page.locator('[data-robby-board-level="0"]').click();
 await expect(page.locator('#robby-board-status')).toHaveText(leaderboardCopy.de.leaderboardError);
 await expect(page.locator('#robby-board-table')).toBeHidden();await expect(page.locator('#robby-board-empty')).toBeHidden();await expect(page.locator('#robby-board-results .results-loader')).toHaveCSS('opacity','0');
 await expect(page.locator(removedControls)).toHaveCount(0);await page.screenshot({path:info.outputPath('robby-ranking-unavailable.png')});
 failLevel=false;await page.locator('[data-robby-period=all]').click();await expect(page.locator('#robby-board-rows tr')).toHaveCount(1);await expect(page.locator('#robby-board-status')).toBeEmpty();
 failLevel=true;await page.locator('[data-robby-period=month]').click();await expect(page.locator('#robby-board-status')).toHaveText(leaderboardCopy.de.leaderboardError);await expect(page.locator('#robby-board-rows tr')).toHaveCount(0);
 await page.locator('#robby-board-back').click();await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('#robby-board-back').click();await expect(page.locator('.robby-menu')).toBeVisible();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready');expect(errors).toEqual([]);
});
