import {test,expect,type Page} from './fixtures';
import {gameRecentCopy} from '../src/lib/game-recent-copy';
import type {RecentGame,RecentRun} from '../src/lib/game-recent';
const games:RecentGame[]=['racer','invaders','robby','doku'];
function entries(game:RecentGame):RecentRun[]{return Array.from({length:10},(_,i)=>{
 const base={rank:i===0?143:i===1?1:i+1,publishedAt:new Date(Date.now()-(i+1)*60000).toISOString(),elapsedMs:240000+i*1000};
 if(game==='racer')return {...base,board:i%3===0?{game:'jacktools-racer',mode:'endless',track:'procedural',ruleset:'endless-v1'}:{game:'jacktools-racer',mode:'circuit',track:i%3===1?'neon-ring':'jacktools-speedway',ruleset:i%3===1?'neon-ring-v1':'speedway-v1'},points:8000+i,distanceMm:12000000,checkpoints:3};
 if(game==='doku')return {...base,board:i%3===0?{game:'jackdoku',mode:'daily',track:'hard',ruleset:'sudoku-v1',day:'2026-12-31'}:{game:'jackdoku',mode:'random',track:i%3===1?'easy':'medium',ruleset:'sudoku-v1'},checks:i%2,hints:0};
 if(game==='robby')return {...base,board:{game:'robby-quest',mode:'level',track:i%2?'level-60':'level-01',ruleset:'workshop-v1'},points:800,steps:80+i};
 return {...base,board:{game:'jackinvaders',mode:'classic',track:'formation',ruleset:'classic3d-v3'},points:8000+i,wave:3,kills:80};
});}
async function mock(page:Page){
 const state={empty:false,failed:false,delay:0,calls:[] as {path:string;query:Record<string,string>;method:string}[]};
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/v1/games/**',async route=>{
  const url=new URL(route.request().url()),game=url.pathname.split('/')[4] as RecentGame;state.calls.push({path:url.pathname,query:Object.fromEntries(url.searchParams),method:route.request().method()});
  if(url.pathname.endsWith('/recent/')){const snapshot=state.empty?[]:entries(game),fail=state.failed,delay=state.delay;if(delay)await new Promise(r=>setTimeout(r,delay));await route.fulfill(fail?{status:503,json:{error:'unavailable'}}:{json:{entries:snapshot}});return;}
  if(url.pathname.endsWith('/daily/')){await route.fulfill({json:{day:'2027-01-01',difficulty:'medium',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}});return;}
  const row=game==='doku'?{rank:1,elapsedMs:240000,checks:0,hints:0,tier:0,isOwn:false}:game==='robby'?{rank:1,points:800,steps:80,elapsedMs:240000,isOwn:false}:game==='invaders'?{rank:1,points:8000,wave:3,kills:80,elapsedMs:240000,isOwn:false}:{rank:1,points:8000,distanceMm:12000000,checkpoints:3,elapsedMs:240000,isOwn:false};
  await route.fulfill({json:{entries:[row],ownRun:null}});
 });return state;
}
test('default activity mixes all modes, levels and difficulties in ten chronological rows without choosing filters',async({page},info)=>{
 const state=await mock(page);await page.goto('/de/');
 for(const game of games){
  const tile=page.locator(`[data-catalog-board][data-game=${game}]`);await expect(tile.locator('[data-catalog-recent-list]')).toBeVisible();await expect(tile.locator('.catalog-recent-row')).toHaveCount(10);await expect(tile.locator('[data-catalog-ranking-controls]')).toBeHidden();await expect(tile.locator('select:visible')).toHaveCount(0);await expect(tile.locator('[data-catalog-view=recent]')).toHaveAttribute('aria-pressed','true');await expect(tile.locator('[data-catalog-table]')).toBeHidden();
  await expect(tile.locator('.catalog-recent-row').first()).toContainText('143');await expect(tile.locator('.catalog-recent-row').nth(1)).toContainText('🥇');await expect(tile.locator('time')).toHaveCount(10);await expect(tile.locator('time').first()).toHaveAttribute('datetime',/^20\d\d-/);
 }
 expect(state.calls).toHaveLength(4);expect(state.calls.every(c=>c.method==='GET'&&c.path.endsWith('/recent/')&&Object.keys(c.query).length===0)).toBe(true);
 const racer=page.locator('[data-game=racer]'),doku=page.locator('[data-game=doku]'),robby=page.locator('[data-game=robby]');
 for(const text of ['Endlosfahrt','Rundstreckenrennen','Neon-Ring','JackTools Speedway'])await expect(racer.locator('[data-catalog-recent-list]')).toContainText(text);
 for(const text of ['Tagesaufgabe','Freies Spiel','Leicht','Mittel','Schwer','2026'])await expect(doku.locator('[data-catalog-recent-list]')).toContainText(text);
 await expect(robby.locator('[data-catalog-recent-list]')).toContainText('Level 01');await expect(robby.locator('[data-catalog-recent-list]')).toContainText('Level 60');
 for(const width of [320,390,1440]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.setViewportSize({width:info.project.name==='mobile'?390:1440,height:1000});
 await doku.scrollIntoViewIfNeeded();await doku.screenshot({path:info.outputPath('latest-doku-mixed.png')});await racer.scrollIntoViewIfNeeded();await racer.screenshot({path:info.outputPath('latest-racer-mixed.png')});
});
test('four languages keep the familiar empty illustrations, and rankings remain a separate optional view',async({page})=>{
 const state=await mock(page);state.empty=true;
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');const tile=page.locator('[data-game=doku]');await expect(tile.locator('[data-leaderboard-empty]')).toBeVisible();await expect(tile.locator('[data-doku-artwork]')).toBeVisible();await expect(tile.locator('[data-catalog-view=recent]')).toHaveText(gameRecentCopy(lang).recent);await expect(tile.locator('[data-catalog-view=leaderboard]')).toHaveText(gameRecentCopy(lang).ranking);await expect(tile.locator('[data-leaderboard-empty] a')).toHaveAttribute('href','/'+lang+'/jackdoku/');
 }
 const tile=page.locator('[data-game=doku]');await tile.locator('[data-catalog-view=leaderboard]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();await expect(tile.locator('[data-catalog-doku-mode=daily]')).toHaveAttribute('aria-pressed','true');expect(state.calls.at(-1)!.query).toMatchObject({mode:'daily',day:'2027-01-01',track:'medium',period:'all'});
 await tile.locator('[data-catalog-doku-mode=random]').click();await tile.locator('[data-catalog-difficulty=hard]').click();await tile.locator('[data-catalog-period=week]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');expect(state.calls.at(-1)!.query).toMatchObject({mode:'random',track:'hard',period:'week'});
 state.empty=false;await tile.locator('[data-catalog-view=recent]').click();await expect(tile.locator('.catalog-recent-row')).toHaveCount(10);await expect(tile.locator('[data-catalog-ranking-controls]')).toBeHidden();await expect(tile.locator('[data-catalog-table]')).toBeHidden();expect(state.calls.at(-1)!.path).toContain('/recent/');
});
test('late activity cannot replace a selected ranking and an outage never appears as an empty activity list',async({page})=>{
 const state=await mock(page);state.delay=900;await page.goto('/de/');const tile=page.locator('[data-game=racer]');await tile.locator('[data-catalog-view=leaderboard]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();await expect(tile.locator('[data-catalog-recent-list]')).toBeHidden();
 state.delay=0;state.failed=true;await tile.locator('[data-catalog-view=recent]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');await expect(tile.locator('[data-catalog-status]')).toHaveText('Die Ranglistenwerte können aktuell nicht geladen werden.');await expect(tile.locator('[data-leaderboard-empty]')).toBeHidden();await expect(tile.locator('[data-catalog-recent-list]')).toBeHidden();
 await tile.locator('[data-catalog-view=leaderboard]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();state.failed=false;await tile.locator('[data-catalog-view=recent]').click();await expect(tile.locator('.catalog-recent-row')).toHaveCount(10);expect(state.calls.every(c=>c.method==='GET')).toBe(true);
});

test('switching directly from recent games to a weekly ranking never paints the recent list in the ranking view',async({page})=>{
 await mock(page);await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/de/');
 const tile=page.locator('[data-catalog-board][data-game=racer]'),recent=tile.locator('[data-catalog-recent-list]');
 await expect(recent).toBeVisible();await expect(tile).not.toHaveAttribute('aria-busy','true');await expect(recent).toHaveCSS('opacity','1');
 await page.evaluate(()=>{
  const root=document.querySelector<HTMLElement>('[data-catalog-board][data-game=racer]')!,list=root.querySelector<HTMLElement>('[data-catalog-recent-list]')!;
  const state={running:true,wrongFrames:0};(window as any).catalogFrames=state;
  const frame=()=>{if(!state.running)return;const css=getComputedStyle(list);if(root.dataset.catalogView==='leaderboard'&&!list.hidden&&css.display!=='none'&&Number(css.opacity)>.01)state.wrongFrames++;requestAnimationFrame(frame);};requestAnimationFrame(frame);
 });
 await tile.locator('[data-catalog-view=leaderboard]').click();await tile.locator('[data-catalog-period=week]').click();
 await expect(tile).not.toHaveAttribute('aria-busy','true');await expect(tile.locator('[data-catalog-table]')).toBeVisible();await expect(recent).toBeHidden();
 const wrongFrames=await page.evaluate(()=>{const state=(window as any).catalogFrames;state.running=false;return state.wrongFrames;});expect(wrongFrames).toBe(0);
});

test('starting another results transition does not replay an already invisible outgoing list',async({page})=>{
 await mock(page);await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/de/');
 await page.evaluate(async()=>{
  const path='/src/lib/stable-results.ts',{createStableResults}=await import(path),container=document.createElement('div'),content=document.createElement('div');content.textContent='Previous results';container.append(content);document.body.append(container);
  const frames:unknown[]=[],animate=content.animate.bind(content);content.animate=((...args:Parameters<typeof animate>)=>{frames.push(args[0]);return animate(...args);}) as typeof content.animate;
  const transition=createStableResults(container,content);(window as any).resultsTransitionTest={transition,content,container,frames};void transition.begin();
 });
 await expect.poll(()=>page.evaluate(()=>getComputedStyle((window as any).resultsTransitionTest.content).opacity)).toBe('0');
 const starts=await page.evaluate(()=>{const state=(window as any).resultsTransitionTest;void state.transition.begin();return state.frames;});expect(starts).toHaveLength(1);
 await page.evaluate(()=>{const state=(window as any).resultsTransitionTest;state.transition.finish();state.container.remove();});
});
