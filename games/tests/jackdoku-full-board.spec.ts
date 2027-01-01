import {test,expect,type Page} from './fixtures';
import {createRun,serialize,conflicts,RUN_KEY,STATS_KEY,type DisplayMode} from '../src/lib/jackdoku-engine';
import {DAILY_RUN_KEY} from '../src/lib/doku-daily';
import {jackdokuCopy} from '../src/lib/jackdoku-copy';
import {CELEBRATION_DURATION_MS,CELEBRATION_ORDER} from '../src/lib/jackdoku-view';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
});
const shellId='#jackdoku-shell';
const saved=(page:Page,key=RUN_KEY)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key);
async function prepareFullBoard(page:Page,mode:DisplayMode='colors',lang:'de'|'en'|'es'|'fr'='de',mistakes=8,daily=false){
 const run=createRun('hard',4371),free=run.givens.flatMap((v,i)=>v?[]:[i]),wrong=free.slice(0,mistakes);
 run.values=[...run.solution];run.elapsed=65000;
 for(const cell of wrong)run.values[cell]=run.solution[cell]%9+1;
 const last=free.find(i=>!wrong.includes(i)&&run.values.filter(v=>v===run.solution[i]).length<=9)!;
 expect(last).toBeDefined();run.values[last]=0;
 if(daily)run.daily={day:'2027-01-01',ruleset:'sudoku-v1'};
 const key=daily?DAILY_RUN_KEY:RUN_KEY;
 // Seed outside the game so a previous game's pagehide save cannot overwrite
 // the next fixture; this also works across several languages in one test.
 await page.goto('/'+lang+'/');
 await page.evaluate(({key,raw,mode})=>{
  localStorage.setItem(key,raw);
  localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode,sound:false,music:false}));
 },{key,raw:serialize(run),mode});
 await page.goto('/'+lang+'/jackdoku/');
 if(daily)await page.locator('[data-doku-play-mode=daily]').click();
 await page.locator('#doku-start').click();await expect(page.locator(shellId)).toHaveAttribute('data-state','playing');
 await page.locator(`[data-cell="${last}"]`).click();
 return {run,wrong,last,key,fill:()=>page.locator(`#doku-keypad [data-value="${run.solution[last]}"]`).click()};
}

for(const mode of ['numbers','symbols','colors'] as const)test(`full incorrect ${mode} board animates first, then shows only an eight-error count for three seconds`,async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 const {run,last,fill}=await prepareFullBoard(page,mode),shell=page.locator(shellId),toast=page.locator('#doku-toast');
 await fill();await expect(shell).toHaveAttribute('data-state','celebrating');await expect(shell).toHaveAttribute('data-celebrating','true');
 await expect(toast).toBeHidden();await expect(page.locator('#doku-result')).toBeHidden();
 expect(await page.locator('.doku-play').evaluate(el=>(el as HTMLElement).inert)).toBe(true);
 const lights=await page.locator('#doku-board .doku-cell').evaluateAll(cells=>cells.map(cell=>{const s=getComputedStyle(cell,':after');return {name:s.animationName,delay:parseFloat(s.animationDelay)};}));
 for(const [order,cell] of CELEBRATION_ORDER.entries()){expect(lights[cell].name).toBe('doku-win-light');expect(lights[cell].delay).toBeCloseTo(order*.016,3);}
 await page.keyboard.press('Delete');expect((await saved(page)).values[last]).toBe(run.solution[last]);
 await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-celebrating','false');
 await expect(toast).toBeVisible();await expect(toast).toHaveAttribute('data-kind','warning');await expect(page.locator('#doku-toast-message')).toHaveText('8 Felder falsch');
 await expect(page.locator('#doku-overlay')).toBeHidden();await expect(page.locator('#doku-clear-wrong')).toBeHidden();
 const state=await saved(page);expect(state.counted).toBe(false);expect(state.checks).toBe(0);expect(state.hints).toBe(0);
 const expected=[...run.values];expected[last]=run.solution[last];
 expect(state.values).toEqual(expected);
 expect(await page.locator('#doku-board .error').evaluateAll(cells=>cells.map(cell=>Number((cell as HTMLElement).dataset.cell)))).toEqual(conflicts(expected));
 expect((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),STATS_KEY))?.hard?.solved??0).toBe(0);
 await page.screenshot({path:info.outputPath(`full-board-${mode}-toast.png`),animations:'disabled'});
 await page.waitForTimeout(1400);await expect(toast).toBeVisible();await expect(toast).toBeHidden({timeout:2200});
 // The toast reveals no positions and is not an implicit check. The explicit
 // action remains the only way to expose and bulk-delete the actual mistakes.
 await page.locator('#doku-check').click();await expect(page.locator('#doku-clear-wrong')).toBeVisible();expect((await saved(page)).checks).toBe(1);
 await page.locator('#doku-clear-wrong').click();expect((await saved(page)).values.filter((v:number)=>!v)).toHaveLength(8);
});

test('full-board error counts use singular and plural copy in every language and respect reduced motion',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  const {key,fill}=await prepareFullBoard(page,'colors',lang,1);await fill();
  await expect(page.locator(shellId)).toHaveAttribute('data-state','playing');await expect(page.locator(shellId)).toHaveAttribute('data-celebrating','false');
  await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy[lang].fullWrongOne);await expect(page.locator('#doku-toast')).toBeVisible();
  expect((await saved(page,key)).checks).toBe(0);
  const {fill:fillMany}=await prepareFullBoard(page,'symbols',lang,8);await fillMany();
  await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy[lang].fullWrongMany.replace('{count}','8'));
 }
});

test('pausing a filled-board animation cancels its pending toast and never opens a victory menu',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});const {fill}=await prepareFullBoard(page);await fill();
 await expect(page.locator(shellId)).toHaveAttribute('data-state','celebrating');await page.keyboard.press('KeyP');
 await expect(page.locator(shellId)).toHaveAttribute('data-state','paused');await expect(page.locator('#doku-main-menu')).toBeVisible();await expect(page.locator('#doku-result')).toBeHidden();
 await expect(page.locator('#doku-menu-title')).toHaveText(jackdokuCopy.de.paused);
 await page.locator('#doku-start').click();await page.waitForTimeout(CELEBRATION_DURATION_MS+150);
 await expect(page.locator(shellId)).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-toast')).toBeHidden();
 await page.keyboard.press('Delete');await expect(page.locator('#doku-filled')).toHaveText('80 / 81');
});

test('changing reduced-motion preference during a full-board animation finishes it without leaving input locked',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});const {fill}=await prepareFullBoard(page);await fill();
 await expect(page.locator(shellId)).toHaveAttribute('data-state','celebrating');await page.emulateMedia({reducedMotion:'reduce'});
 await expect(page.locator(shellId)).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-toast-message')).toHaveText('8 Felder falsch');
 await page.keyboard.press('Delete');await expect(page.locator('#doku-filled')).toHaveText('80 / 81');await expect(page.locator('#doku-toast')).toBeHidden();
});

test('a full incorrect daily board stays playable and is neither counted nor offered for publication',async({page})=>{
 const {fill,key}=await prepareFullBoard(page,'colors','de',8,true);await fill();
 await expect(page.locator('#doku-toast-message')).toHaveText('8 Felder falsch');await expect(page.locator(shellId)).toHaveAttribute('data-state','playing');
 await expect(page.locator('#doku-result')).toBeHidden();await expect(page.locator('#doku-publish')).toBeHidden();
 const state=await saved(page,key);expect(state.daily.day).toBe('2027-01-01');expect(state.counted).toBe(false);expect(state.checks).toBe(0);expect(state.hints).toBe(0);
 await page.keyboard.press('Delete');await expect(page.locator('#doku-filled')).toHaveText('80 / 81');
});

test('correcting the last mistake after a full-board warning still produces exactly one genuine victory',async({page})=>{
 const {run,wrong,fill}=await prepareFullBoard(page,'colors','de',1);await fill();
 await expect(page.locator('#doku-toast-message')).toHaveText('1 Feld falsch');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator(`[data-cell="${wrong[0]}"]`).click();await page.keyboard.press(String(run.solution[wrong[0]]));
 await expect(page.locator(shellId)).toHaveAttribute('data-state','celebrating');await expect(page.locator('#doku-toast')).toBeHidden();
 await expect(page.locator(shellId)).toHaveAttribute('data-state','won');await expect(page.locator('#doku-result')).toBeVisible();
 const state=await saved(page);expect(state.counted).toBe(true);expect(state.values).toEqual(run.solution);expect(state.checks).toBe(0);expect(state.hints).toBe(0);
 const stats=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STATS_KEY);expect(stats.hard.solved).toBe(1);expect(stats.hard.helped).toBe(0);
 await page.reload();await expect(page.locator('#doku-result')).toBeVisible();expect((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STATS_KEY)).hard.solved).toBe(1);
});
