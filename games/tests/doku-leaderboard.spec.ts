import {showCatalogRankings} from './catalog-view';
import {test,expect,type Page} from './fixtures';
import {createPuzzle,createRun,serialize,RUN_KEY,type Difficulty} from '../src/lib/jackdoku-engine';
const id='aaaaaaaa-0000-0000-0000-000000000001',ticket='a'.repeat(64);
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),RUN_KEY);
async function mock(page:Page,offline=false){
 const calls:{path:string;body:any;query:Record<string,string>}[]=[];
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/v1/games/doku/**',async route=>{
  const request=route.request(),url=new URL(request.url()),body=request.postDataJSON();calls.push({path:url.pathname,body,query:Object.fromEntries(url.searchParams)});
  if(offline){await route.fulfill({status:503,json:{error:'unavailable'}});return;}
  const entries=[{rank:1,elapsedMs:240000,checks:0,hints:0,tier:0,isOwn:false},{rank:2,elapsedMs:60000,checks:3,hints:0,tier:1,isOwn:false},{rank:3,elapsedMs:12000,checks:1,hints:2,tier:2,isOwn:false}];
  if(url.pathname.endsWith('/daily/'))await route.fulfill({json:{day:'2026-12-31',difficulty:'medium',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}});
  else if(url.pathname.includes('tickets'))await route.fulfill({status:201,json:{ticket}});
  else if(url.pathname.includes('preview'))await route.fulfill({json:{rank:2,entries:[entries[0],{...entries[1],...body,rank:2,isOwn:true,tier:body.hints?2:body.checks?1:0},entries[2]]}});
  else if(url.pathname.includes('runs'))await route.fulfill({status:201,json:{runId:id}});
  else await route.fulfill({json:{entries,ownRun:url.searchParams.has('ownRun')?{...entries[1],isOwn:true}:null}});
 });return calls;
}
async function solve(page:Page){
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed);
 await page.evaluate(solution=>{for(let i=0;i<81;i++)if(document.querySelector<HTMLElement>(`[data-cell="${i}"]`)!.dataset.given==='false'){
  document.querySelector<HTMLButtonElement>(`[data-cell="${i}"]`)!.click();document.querySelector<HTMLButtonElement>(`#doku-keypad [data-value="${solution[i]}"]`)!.click();
 }},puzzle.solution);
 await expect(page.locator('#doku-result')).toBeVisible();
}
async function nearlyDone(page:Page,difficulty:Difficulty='easy',ranked=true){
 const run=createRun(difficulty,42);run.values=[...run.solution];const last=run.givens.findIndex(v=>!v);run.values[last]=0;run.elapsed=240000;
 if(ranked)run.ranking={ruleset:'sudoku-v1',ticket};
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);localStorage.setItem('jacktools.jackdoku.settings.v1','{"sound":false,"music":false}');},{key:RUN_KEY,raw:serialize(run)});
 return {run,last};
}
test('difficulty/period list is read-only, grouped, responsive and closes without starting',async({page},info)=>{
 const calls=await mock(page);await page.goto('/de/jackdoku/');await page.locator('#doku-board-open').click();
 await expect(page.locator('#doku-board-table')).toBeVisible();await expect(page.locator('.doku-board-group')).toHaveCount(0);await expect(page.locator('#doku-board-rows tr')).toHaveCount(3);await expect(page.locator('#doku-board-rows th')).toHaveCount(0);
 await expect(page.locator('#doku-board-rows')).toContainText('🥇');for(const group of ['Ohne Hilfe','Mit Prüfungen','Mit Hinweisen'])await expect(page.locator('#doku-board-rows')).not.toContainText(group);
 await page.locator('[data-doku-board-difficulty=hard]').click();await page.locator('[data-doku-board-period=month]').click();await expect(page.locator('#doku-board-table')).toBeVisible();
 expect(calls.at(-1)!.query.track).toBe('hard');expect(calls.at(-1)!.query.period).toBe('month');expect(calls.every(c=>c.path.endsWith('/leaderboard/'))).toBe(true);
 const bounds=await page.locator('#doku-leaderboard').boundingBox();expect(bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width);expect(bounds!.y).toBeGreaterThanOrEqual(0);
 await expect(page.locator('#doku-board-results')).not.toHaveAttribute('aria-busy','true');await page.screenshot({path:info.outputPath('doku-global-board.png')});
 await page.keyboard.press('Escape');await expect(page.locator('#doku-leaderboard')).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','ready');
});
test('new game ticket survives reload; hints count on opening and reading time counts but pauses do not',async({page})=>{
 const calls=await mock(page);await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();
 await expect.poll(async()=>(await saved(page)).ranking?.ticket).toBe(ticket);expect(calls.filter(c=>c.path.endsWith('/tickets/'))).toHaveLength(1);
 await page.locator('#doku-hint').click();await expect(page.locator('#doku-hint-panel')).toBeVisible();const before=await saved(page);expect(before.hints).toBe(1);
 await page.waitForTimeout(1400);expect((await saved(page)).elapsed).toBeGreaterThan(before.elapsed+500);
 await page.locator('#doku-hint-back').click();await page.locator('#doku-pause').click();const paused=await saved(page);await page.waitForTimeout(1100);expect((await saved(page)).elapsed).toBe(paused.elapsed);
 await page.reload();await page.locator('#doku-start').click();expect((await saved(page)).ranking.ticket).toBe(ticket);expect((await saved(page)).hints).toBe(1);expect(calls.filter(c=>c.path.endsWith('/tickets/'))).toHaveLength(1);
 await page.locator('#doku-check').click();await expect.poll(async()=>(await saved(page)).checks).toBe(1);
 await solve(page);await expect(page.locator('#doku-publish')).toBeVisible();expect(calls.filter(c=>c.path.endsWith('/runs/'))).toHaveLength(0);
 const preview=calls.find(c=>c.path.endsWith('/preview/'))!.body;expect(preview.hints).toBe(1);expect(preview.checks).toBe(1);expect(preview.solution).toBeUndefined();
 await page.locator('#doku-publish-skip').click();await expect(page.locator('#doku-publish')).toBeHidden();expect(calls.filter(c=>c.path.endsWith('/runs/'))).toHaveLength(0);
});
test('completion previews neighbors and publishes only on approval; local ID survives reload and prevents another upload',async({page},info)=>{
 const {run,last}=await nearlyDone(page,'medium');const calls=await mock(page);await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();
 await page.locator(`[data-cell="${last}"]`).click();await page.locator(`#doku-keypad [data-value="${run.solution[last]}"]`).click();await expect(page.locator('#doku-publish')).toBeVisible();
 await expect(page.locator('#doku-publish-rank')).toHaveText('Platz #2');await expect(page.locator('#doku-publish-rows tr[data-own=true]')).toHaveCount(1);await expect(page.locator('#doku-publish-rows th')).toHaveCount(0);expect(calls.some(c=>c.path.endsWith('/runs/'))).toBe(false);
 await page.screenshot({path:info.outputPath('doku-placement-preview.png')});
 await page.locator('#doku-publish-yes').click();await expect(page.locator('#doku-publish')).toBeHidden();await expect.poll(async()=>(await saved(page)).ranking?.runId).toBe(id);await expect(page.locator('[data-game-toast]')).toHaveText('Ergebnis veröffentlicht');await expect(page.locator('[data-game-toast]')).toBeVisible();
 const submitted=calls.find(c=>c.path.endsWith('/runs/'))!.body;expect(submitted.ticket).toBe(ticket);expect(submitted.result.solution).toBe(run.solution.join(''));expect(submitted.result.hints).toBe(0);
 await page.reload();await expect(page.locator('#doku-result')).toBeVisible();await expect(page.locator('#doku-publish')).toBeHidden();await page.locator('#doku-result-menu').click();await page.locator('#doku-board-open').click();
 await expect(page.locator('#doku-board-saved')).toContainText(id);await expect(page.locator('#doku-board-publish')).toBeHidden();expect(calls.filter(c=>c.path.endsWith('/runs/'))).toHaveLength(1);
});
test('offline and legacy games finish normally without publication question; list reports failure',async({page})=>{
 await nearlyDone(page,'hard',false);await mock(page,true);await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();await solve(page);
 await expect(page.locator('#doku-result')).toBeVisible();await page.waitForTimeout(500);await expect(page.locator('#doku-publish')).toBeHidden();
 await page.locator('#doku-result-menu').click();await page.locator('#doku-board-open').click();await expect(page.locator('#doku-board-status')).toContainText('nicht erreichbar');
});
test('all languages and catalogue difficulty ranking work without creating participation tickets',async({page})=>{
 const calls=await mock(page);
 for(const lang of ['de','en','es','fr']){await page.goto('/'+lang+'/jackdoku/');await page.locator('#doku-board-open').click();await expect(page.locator('#doku-board-table')).toBeVisible();await expect(page.locator('#doku-leaderboard details')).toHaveCount(0);await expect(page.locator('#doku-leaderboard')).not.toContainText('→');await page.locator('#doku-board-close').click();}
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 await page.goto('/de/');await showCatalogRankings(page);const tile=page.locator('[data-catalog-board][data-game=doku]');await tile.scrollIntoViewIfNeeded();await tile.locator('[data-catalog-doku-mode=random]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();await tile.locator('[data-catalog-difficulty=hard]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();await expect(tile).not.toHaveAttribute('aria-busy','true');
 expect(calls.at(-1)!.query.track).toBe('hard');expect(calls.some(c=>c.path.endsWith('/tickets/'))).toBe(false);
});

test('skipped result can be offered manually; failed publication can retry without duplicating and menu shortcuts stay blocked',async({page})=>{
 await nearlyDone(page);const calls=await mock(page);let writes=0;
 await page.route('**/api/v1/games/doku/runs/',route=>{writes++;return route.fulfill(writes===1?{status:503,json:{error:'unavailable'}}:{status:201,json:{runId:id}});});
 await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();await solve(page);await expect(page.locator('#doku-publish')).toBeVisible();await page.locator('#doku-publish-skip').click();
 await page.locator('#doku-result-menu').click();await page.locator('#doku-board-open').click();await page.locator('#doku-board-publish').click();await expect(page.locator('#doku-publish')).toBeVisible();
 await page.keyboard.press('p');await expect(page.locator('#doku-publish')).toBeVisible();await page.locator('#doku-publish-yes').click();await expect(page.locator('#doku-publish-status')).toContainText('fehlgeschlagen');
 await expect(page.locator('#doku-publish-yes')).toBeEnabled();await page.locator('#doku-publish-yes').click();await expect(page.locator('#doku-publish')).toBeHidden();expect(writes).toBe(2);expect((await saved(page)).ranking.runId).toBe(id);
 expect(calls.filter(c=>c.path.endsWith('/preview/'))).toHaveLength(2);
});

test('a backend outage after obtaining a ticket never opens a publication question',async({page})=>{
 await nearlyDone(page,'hard',true);const calls=await mock(page,true);await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();await solve(page);
 await expect.poll(()=>calls.filter(c=>c.path.endsWith('/preview/')).length).toBe(1);await expect(page.locator('#doku-result')).toBeVisible();await expect(page.locator('#doku-publish')).toBeHidden();expect(calls.some(c=>c.path.endsWith('/runs/'))).toBe(false);
});
