import {test,expect,type Page} from './fixtures';
import {dokuBoardCopy} from '../src/lib/doku-board-copy';
import {formatDokuTime,type DokuEntry} from '../src/lib/doku-leaderboard';
import {createRun,serialize,RUN_KEY} from '../src/lib/jackdoku-engine';
import {colorSchemes} from '../src/lib/engine';

const entries=(count=12,elapsedMs=60000):DokuEntry[]=>Array.from({length:count},(_,i)=>({rank:i+1,elapsedMs:elapsedMs+i*1000,checks:i<5?0:1,hints:i<9?0:1,tier:i<5?0:i<9?1:2,isOwn:false}));
async function mock(page:Page){
 const state={entries:entries(),offline:false,delay:0,calls:[] as {method:string;path:string;query:Record<string,string>}[]};
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>localStorage.setItem('jacktools.jackdoku.settings.v1','{"sound":false,"music":false}'));
 await page.route('**/api/v1/games/doku/**',async route=>{
  const url=new URL(route.request().url());state.calls.push({method:route.request().method(),path:url.pathname,query:Object.fromEntries(url.searchParams)});
  if(url.pathname.endsWith('/daily/')){await route.fulfill({json:{day:'2026-12-31',difficulty:'hard',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}});return;}
  const snapshot={entries:structuredClone(state.entries),ownRun:null},offline=state.offline,delay=state.delay;
  if(delay)await new Promise(r=>setTimeout(r,delay));
  await route.fulfill(offline?{status:503,json:{error:'unavailable'}}:{json:snapshot});
 });return state;
}

test('free-play Top 10 follows the selected difficulty and its trophy opens the matching all-time list',async({page},info)=>{
 const state=await mock(page);await page.goto('/de/jackdoku/');await expect(page.locator('#doku-free-table')).toBeVisible();
 for(const id of ['#doku-free-reload','#doku-board-open']){const box=(await page.locator(id).boundingBox())!;expect(box.width).toBe(44);expect(box.height).toBe(44);await expect(page.locator(id+' svg')).toHaveCount(1);}
 await expect(page.locator('#doku-free-rows tr')).toHaveCount(10);await expect(page.locator('#doku-free-card')).toContainText('Top 10 · Gesamt');
 await expect(page.locator('#doku-free-rows tr').first()).toContainText('🥇');await expect(page.locator('#doku-free-rows tr').nth(2)).toContainText('🥉');
 await page.locator('[name=doku-level][value=hard]').check();await expect(page.locator('#doku-free-table')).toBeVisible();
 await expect(page.locator('#doku-free-card')).toHaveAttribute('data-difficulty','hard');
 expect(state.calls.at(-1)!.query).toMatchObject({mode:'random',track:'hard',period:'all'});expect(state.calls.at(-1)!.query.day).toBeUndefined();
 await page.locator('#doku-board-open').click();await expect(page.locator('#doku-board-table')).toBeVisible();
 await expect(page.locator('[data-doku-board-difficulty=hard]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-doku-board-period=all]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#doku-board-rows tr:not(.doku-board-group)')).toHaveCount(12);await page.locator('#doku-board-close').click();
 if(info.project.name==='desktop'){
  await page.setViewportSize({width:1024,height:600});
  expect(await page.locator('#doku-main-menu').evaluate(el=>{const b=el.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1;})).toBe(true);
  expect(await page.locator('#doku-free-table').evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
  if(await page.evaluate(()=>document.fullscreenEnabled)){
   await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');
   expect(await page.locator('#doku-main-menu').evaluate(el=>{const b=el.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+1;})).toBe(true);await page.locator('[data-doku-fullscreen]').click();
  }
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:info.outputPath('free-top10.png')});
 expect(state.calls.every(c=>c.method==='GET')).toBe(true);
});

test('empty free-play preview shares the theme-aware illustration in all languages and an outage is not an empty list',async({page})=>{
 const state=await mock(page);state.entries=[];
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await expect(page.locator('#doku-free-empty')).toBeVisible();await expect(page.locator('#doku-free-empty h4')).toHaveText(dokuBoardCopy(lang).empty);
  await expect(page.locator('#doku-board-open')).toHaveAccessibleName(dokuBoardCopy(lang).read);
 }
 await page.locator('#doku-board-open').click();await expect(page.locator('#doku-board-empty')).toBeVisible();
 const art=page.locator('#doku-free-empty [data-doku-artwork]'),overlayArt=page.locator('#doku-board-empty [data-doku-artwork]'),colours=new Set<string>();
 await expect(overlayArt).toBeVisible();await expect(page.locator('#doku-board-empty img')).toHaveCount(0);
 for(const palette of colorSchemes){await page.evaluate(palette=>document.documentElement.dataset.palette=palette,palette);const stroke=await art.evaluate(svg=>getComputedStyle(svg.querySelector('g')!).stroke);colours.add(stroke);expect(await overlayArt.evaluate(svg=>getComputedStyle(svg.querySelector('g')!).stroke)).toBe(stroke);}expect(colours.size).toBe(8);
 await page.locator('[data-doku-board-mode=daily]').click();await expect(page.locator('#doku-board-empty')).toBeVisible();await expect(overlayArt).toBeVisible();await page.locator('#doku-board-close').click();
 state.offline=true;await page.locator('#doku-free-reload').click();await expect(page.locator('#doku-free-board-status')).toHaveText(dokuBoardCopy('fr').error);await expect(page.locator('#doku-free-empty')).toBeHidden();
 state.offline=false;state.entries=entries(2);await page.locator('#doku-free-reload').click();await expect(page.locator('#doku-free-rows tr')).toHaveCount(2);await expect(page.locator('#doku-free-table')).toBeVisible();
 expect(state.calls.every(c=>c.method==='GET')).toBe(true);
});

test('late responses cannot replace a newer difficulty or the daily preview',async({page})=>{
 const state=await mock(page);state.delay=750;await page.goto('/de/jackdoku/');await expect.poll(()=>state.calls.length).toBeGreaterThan(0);
 state.delay=0;state.entries=entries(1,155000);await page.locator('[name=doku-level][value=medium]').check();await expect(page.locator('#doku-free-table')).toBeVisible();
 await expect(page.locator('#doku-free-rows tr')).toHaveCount(1);await expect(page.locator('#doku-free-rows')).toContainText(formatDokuTime(155000,'de'));
 state.delay=750;await page.locator('#doku-free-reload').click();await page.locator('[data-doku-play-mode=daily]').click();
 await expect(page.locator('#doku-daily-table')).toBeVisible();await expect(page.locator('#doku-free-card')).toBeHidden();
 state.delay=0;state.entries=entries(2);await page.locator('[data-doku-play-mode=random]').click();await expect(page.locator('#doku-free-table')).toBeVisible();await expect(page.locator('#doku-free-rows tr')).toHaveCount(2);
 await expect(page.locator('#doku-free-card')).toHaveAttribute('data-difficulty','medium');await expect(page.locator('#doku-daily-card')).toBeHidden();
});

test('selecting another preview difficulty never changes the saved puzzle or its resume behavior',async({page})=>{
 await mock(page);const run=createRun('easy',42);run.ranking={ruleset:'sudoku-v1',ticket:'a'.repeat(64),runId:'aaaaaaaa-0000-0000-0000-000000000001'};
 await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:RUN_KEY,raw:serialize(run)});
 await page.goto('/de/jackdoku/');await expect(page.locator('#doku-free-table')).toBeVisible();
 await page.locator('[name=doku-level][value=hard]').check();await expect(page.locator('#doku-free-table')).toBeVisible();
 await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).difficulty,RUN_KEY)).toBe('easy');await expect(page.locator('#doku-difficulty')).toHaveText('Leicht');
});
