import {test,expect,type Page} from './fixtures';
import {createRun,createPuzzle,serialize,RUN_KEY,STATS_KEY,type Difficulty} from '../src/lib/jackdoku-engine';
import {DAILY_RUN_KEY,type DokuDailyTask} from '../src/lib/doku-daily';
import {dokuDailyCopy} from '../src/lib/doku-daily-copy';
const id='dddddddd-0000-0000-0000-000000000001';
const task:DokuDailyTask={day:'2026-12-31',difficulty:'hard',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'};
const saved=(page:Page,key=DAILY_RUN_KEY)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key);
async function mock(page:Page){
 const state={task:{...task},offline:false,delay:0,calls:[] as {path:string;body:any;query:Record<string,string>}[]};
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({sound:false,music:false})));
 await page.route('**/api/v1/games/doku/**',async route=>{
  const url=new URL(route.request().url()),body=route.request().postDataJSON();state.calls.push({path:url.pathname,body,query:Object.fromEntries(url.searchParams)});
  if(state.offline){await route.fulfill({status:503,json:{error:'unavailable'}});return;}
  if(url.pathname.includes('/daily/')){if(state.delay)await new Promise(r=>setTimeout(r,state.delay));await route.fulfill({json:state.task});}
  else if(url.pathname.includes('/tickets/'))await route.fulfill({status:201,json:{ticket:(state.calls.length%2?'a':'b').repeat(64)}});
  else if(url.pathname.includes('/preview/'))await route.fulfill({json:{rank:1,entries:[{rank:1,elapsedMs:body.elapsedMs,checks:body.checks,hints:body.hints,tier:body.hints?2:body.checks?1:0,isOwn:true}]}});
  else if(url.pathname.includes('/runs/'))await route.fulfill({status:201,json:{runId:id}});
  else await route.fulfill({json:{entries:[],ownRun:null}});
 });return state;
}
async function chooseDaily(page:Page){await page.locator('[data-doku-play-mode=daily]').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-play-mode','daily');}
async function solve(page:Page){
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed);
 await page.evaluate(solution=>{for(let i=0;i<81;i++)if(document.querySelector<HTMLElement>(`[data-cell="${i}"]`)!.dataset.given==='false'){document.querySelector<HTMLButtonElement>(`[data-cell="${i}"]`)!.click();document.querySelector<HTMLButtonElement>(`#doku-keypad [data-value="${solution[i]}"]`)!.click();}},puzzle.solution);
 await expect(page.locator('#doku-result')).toBeVisible();
}
async function seedDaily(page:Page,day=task.day,difficulty:Difficulty=task.difficulty,seed=task.seed){
 const daily=createRun(difficulty,seed);daily.daily={day,ruleset:'sudoku-v1'};daily.elapsed=240000;daily.ranking={ruleset:'sudoku-v1',ticket:'c'.repeat(64)};
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key:DAILY_RUN_KEY,raw:serialize(daily)});return daily;
}

test('free and daily puzzles have independent saves, fixed server difficulty and unrestricted appearance',async({page},info)=>{
 const state=await mock(page);await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();
 await expect.poll(async()=>(await saved(page,RUN_KEY)).ranking?.ticket).toBeTruthy();
 const free=await saved(page,RUN_KEY),puzzle=createPuzzle(free.difficulty,free.seed),cell=puzzle.givens.findIndex(v=>!v);
 await page.locator(`[data-cell="${cell}"]`).click();await page.keyboard.press(String(puzzle.solution[cell]));await page.locator('#doku-pause').click();const freeBefore=await saved(page,RUN_KEY);
 await chooseDaily(page);await expect(page.locator('#doku-daily-date')).toHaveText('31. Dezember 2026');await expect(page.locator('.doku-difficulties')).toBeHidden();await expect(page.locator('[name=doku-level]').first()).toBeDisabled();
 await page.locator('[name=doku-level][value=easy]').evaluate((input:HTMLInputElement)=>input.checked=true);
 await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 await expect.poll(async()=>(await saved(page)).ranking?.ticket).toBeTruthy();const daily=await saved(page);expect(daily.seed).toBe(task.seed);expect(daily.difficulty).toBe('hard');expect(daily.daily.day).toBe(task.day);expect(daily.values).toEqual(createPuzzle(task.difficulty,task.seed).givens);expect((await saved(page,RUN_KEY)).values).toEqual(freeBefore.values);
 await page.locator('#doku-settings-open').click();await page.locator('[data-doku-mode=symbols]').click();await page.locator('[data-doku-piece-style=ceramic]').click();await page.locator('[data-doku-board-material=wood]').click();await page.locator('#doku-settings-background-open').click();await page.locator('[data-doku-background=bamboo]').click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-background','bamboo');expect((await saved(page)).values).toEqual(daily.values);
 await page.locator('#doku-pause').click();await page.screenshot({path:info.outputPath('daily-menu.png')});
 await page.locator('[data-doku-play-mode=random]').click();await page.locator('#doku-start').click();await expect(page.locator(`[data-cell="${cell}"]`)).toHaveAttribute('data-value',String(puzzle.solution[cell]));
 expect((await saved(page)).daily.day).toBe(task.day);expect(state.calls.filter(c=>c.path.endsWith('/tickets/')).at(-1)!.body.board).toEqual({game:'jackdoku',mode:'daily',track:'hard',ruleset:'sudoku-v1',day:task.day});
});

test('rollover preserves the old saved challenge; replay repeats it, publication targets its own day, and a new challenge uses the latest server day',async({page},info)=>{
 await seedDaily(page,'2026-12-30','medium',99);const state=await mock(page);await page.goto('/de/jackdoku/');await chooseDaily(page);await expect(page.locator('#doku-daily-date')).toHaveText('31. Dezember 2026');await expect(page.locator('#doku-daily-saved')).toContainText('30. Dezember 2026');
 await page.locator('#doku-start').click();expect((await saved(page)).seed).toBe(99);await solve(page);await expect(page.locator('#doku-publish')).toBeVisible();
 expect(state.calls.find(c=>c.path.endsWith('/preview/'))!.body.board.day).toBe('2026-12-30');expect(state.calls.find(c=>c.path.endsWith('/preview/'))!.body.period).toBe('all');await expect(page.locator('#doku-publish-period')).toHaveText('30. Dezember 2026');
 await page.locator('#doku-publish-yes').click();await expect(page.locator('#doku-publish')).toBeHidden();expect((await saved(page)).ranking.runId).toBe(id);
 const stats=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),STATS_KEY);expect(stats?.medium?.solved??0).toBe(0);
 await page.locator('#doku-again').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');const replay=await saved(page);expect(replay.seed).toBe(99);expect(replay.daily.day).toBe('2026-12-30');expect(replay.hints).toBe(0);expect(replay.ranking?.runId).toBeUndefined();
 await page.locator('#doku-pause').click();await page.locator('#doku-board-open').click();await expect(page.locator('#doku-board-context')).toContainText('30. Dezember 2026');await expect(page.locator('#doku-board-periods')).toBeHidden();await expect(page.locator('#doku-board-difficulties')).toBeHidden();await expect(page.locator('#doku-board-empty')).toBeVisible();expect(state.calls.filter(c=>c.path.endsWith('/leaderboard/')).at(-1)!.query.day).toBe('2026-12-30');await page.screenshot({path:info.outputPath('daily-leaderboard.png')});await page.locator('#doku-board-close').click();
 state.task={...task,day:'2027-01-01',difficulty:'easy',seed:151};await page.reload();await chooseDaily(page);await expect(page.locator('#doku-daily-date')).toHaveText('1. Januar 2027');await page.locator('#doku-start').click();expect((await saved(page)).daily.day).toBe('2026-12-30');
 await page.locator('#doku-pause').click();await page.locator('#doku-new').click();await expect(page.locator('#doku-replace')).toBeVisible();await page.locator('#doku-replace-confirm').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');const fresh=await saved(page);expect(fresh.daily.day).toBe('2027-01-01');expect(fresh.seed).toBe(151);expect(fresh.difficulty).toBe('easy');
});

test('offline does not invent a daily puzzle and never blocks free play or an already saved daily attempt',async({page})=>{
 const state=await mock(page);state.offline=true;await page.goto('/de/jackdoku/');await chooseDaily(page);await expect(page.locator('#doku-daily-status')).toContainText('nicht erreichbar');await page.locator('#doku-start').click();await expect(page.locator('#doku-daily-status')).toContainText('nicht erreichbar');await expect(page.locator('#jackdoku-shell')).not.toHaveAttribute('data-state','playing');expect(await saved(page)).toBe(null);
 await page.locator('[data-doku-play-mode=random]').click();await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await page.locator('#doku-pause').click();
 state.offline=false;await chooseDaily(page);await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await page.locator('#doku-pause').click();state.offline=true;
 await page.reload();await chooseDaily(page);await expect(page.locator('#doku-daily-status')).toContainText('nicht erreichbar');await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');expect((await saved(page)).daily.day).toBe(task.day);
});

test('all four languages show the daily task in a responsive menu and a late response cannot start a different mode',async({page})=>{
 const state=await mock(page);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await chooseDaily(page);await expect(page.locator('#doku-daily-date')).not.toHaveText('');await expect(page.locator('[data-doku-start-label]')).toHaveText(dokuDailyCopy(lang).start);await expect(page.locator('[data-doku-play-mode=daily]')).toHaveText(dokuDailyCopy(lang).daily);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.locator('[data-doku-play-mode=random]').click();state.delay=600;await chooseDaily(page);await page.locator('#doku-start').click();await page.locator('[data-doku-play-mode=random]').click();await page.waitForTimeout(900);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-play-mode','random');await expect(page.locator('#jackdoku-shell')).not.toHaveAttribute('data-state','playing');
});


test('daily menu fits a short desktop including fullscreen and clearing removes both saves',async({page},info)=>{
 await mock(page);await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();await page.locator('#doku-pause').click();await chooseDaily(page);await page.locator('#doku-start').click();await page.locator('#doku-pause').click();
 expect(await saved(page,RUN_KEY)).not.toBe(null);expect(await saved(page)).not.toBe(null);
 if(info.project.name==='desktop'){
  await page.setViewportSize({width:1024,height:600});
  const fits=()=>page.locator('#doku-main-menu').evaluate(el=>{const box=el.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight+1;});
  expect(await fits()).toBe(true);
  if(await page.evaluate(()=>document.fullscreenEnabled)){
   await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');expect(await fits()).toBe(true);await page.locator('[data-doku-fullscreen]').click();
  }
 }
 await page.locator('#doku-clear').click();await expect(page.locator('#doku-replace-body')).toContainText('Tagesaufgabe');await page.locator('#doku-replace-confirm').click();
 expect(await saved(page,RUN_KEY)).toBe(null);expect(await saved(page)).toBe(null);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-play-mode','random');
});
