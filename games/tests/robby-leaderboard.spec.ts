import {test,expect} from '@playwright/test';
import {robbyBoardCopy} from '../src/lib/robby-board-copy';
const route='/de/jacktools-robby-quest/';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
async function confirm(page:import('@playwright/test').Page){
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 if(await page.locator('#robby-entry').isVisible()){for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();}
}
test('Robby completed levels remain publishable after automatic transition; publication is explicit and retryable',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[],calls:{path:string;body:any}[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:info.project.name==='mobile'?390:1024,height:info.project.name==='mobile'?844:700});
 let published=false,submits=0;
 await page.route('**/api/v1/games/robby/**',async r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();calls.push({path,body});
  if(path.includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.includes('/preview/'))return r.fulfill({json:{rank:2,entries:[{points:800,steps:8,elapsedMs:1620,rank:1,isOwn:false},{points:body.points,steps:body.steps,elapsedMs:body.elapsedMs,rank:2,isOwn:true}]}});
  if(path.includes('/runs/')){submits++;if(submits===1)return r.fulfill({status:503,json:{error:'unavailable'}});published=true;return r.fulfill({json:{runId:'aaaaaaaa-0000-0000-0000-000000000001'}});}
  const entry={points:800,steps:9,elapsedMs:3600,rank:2,isOwn:true};return r.fulfill({json:{entries:published?[{points:800,steps:8,elapsedMs:1620,rank:1,isOwn:false},entry]:[],ownRun:published?entry:null}});
 });
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===0?['############','#RhhhhhhhhE#','############']:originalLevelRows(level);}\n`});
 });
 await page.goto(route);await confirm(page);expect(calls).toHaveLength(0);
 await page.locator('#robby-start').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});
 await expect.poll(()=>calls.filter(c=>c.path.includes('/tickets/')).length).toBe(1);
 // Freeze the first frame of the new-level countdown, as a real pause does.
 await page.evaluate(()=>{const shell=document.querySelector('#robby-shell')!,observer=new MutationObserver(()=>{if(shell.getAttribute('data-level')==='2'&&shell.getAttribute('data-state')==='countdown'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}});observer.observe(shell,{attributes:true});});
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:45000});await page.keyboard.up('ArrowRight');expect(calls.some(c=>c.path.includes('/runs/'))).toBe(false);await page.locator('#robby-publish-skip').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2',{timeout:45000});
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','paused');expect(calls.some(c=>c.path.includes('/runs/'))).toBe(false);
 await expect(page.locator('[data-robby-pending]').first()).toHaveText('1');await page.locator('.robby-menu [data-robby-board-open]').click();
 await expect(page.locator('#robby-board-level')).toHaveValue('0');await expect(page.locator('#robby-board-metrics')).toContainText('800');await expect(page.locator('#robby-board-metrics')).toContainText('9 Schritte');await expect(page.locator('#robby-board-preview')).toContainText('#2');
 await expect(page.locator('#robby-board-empty')).toBeVisible();await expect(page.locator('#robby-board-publish')).toBeEnabled();await page.locator('#robby-board-publish').click();await expect(page.locator('#robby-board-publish-status')).toContainText('erneut');await page.locator('#robby-board-publish').click();
 await expect(page.locator('#robby-board-publish')).toContainText('Veröffentlicht');await expect(page.locator('#robby-board-publish')).toBeDisabled();await expect(page.locator('#robby-board-rows tr')).toHaveCount(2);await expect(page.locator('#robby-board-rows tr').first()).toContainText('🥇');await expect(page.locator('[data-robby-pending]').first()).toBeHidden();
 expect(calls.filter(c=>c.path.includes('/runs/'))).toHaveLength(2);expect(calls.find(c=>c.path.includes('/runs/'))!.body.result).toMatchObject({points:800,steps:9});
 await page.screenshot({path:info.outputPath('robby-level-leaderboard.png')});
 await page.keyboard.press('Escape');await expect(page.locator('.robby-menu')).toBeVisible();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2');await expect(page.locator('#robby-shell')).toHaveAttribute('data-tick','0');
 expect(errors).toEqual([]);
});

test('Robby leaderboard supports four localized periods, narrow layouts, fullscreen and backend failure',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One responsive language matrix');test.setTimeout(180000);
 let offline=false,longList=false;const periods:string[]=[];
 await page.route('**/api/v1/games/robby/**',r=>{
  periods.push(new URL(r.request().url()).searchParams.get('period')!);
  return offline?r.fulfill({status:503,json:{error:'unavailable'}}):r.fulfill({json:{entries:longList?Array.from({length:100},(_,i)=>({rank:i+1,points:800,steps:80+i,elapsedMs:36000,isOwn:false})):[],ownRun:null}});
 });
 for(const lang of ['de','en','es','fr'] as const){
  await page.setViewportSize({width:390,height:844});await page.goto(`/${lang}/jacktools-robby-quest/`);await confirm(page);
  await page.locator('#robby-level-open').click();await page.locator('.robby-journey-board').click();await expect(page.locator('#robby-board-title')).toHaveText(robbyBoardCopy(lang).title);await expect(page.locator('#robby-board-empty')).toBeVisible();
  for(const period of ['week','month','all']){await page.locator(`[data-robby-period="${period}"]`).click();await expect.poll(()=>periods.at(-1)).toBe(period);await expect(page.locator('#robby-board-results')).not.toHaveAttribute('aria-busy','true');await expect(page.locator('#robby-board-empty')).toBeVisible();}
  for(const width of [320,390,1100]){await page.setViewportSize({width,height:844});expect(await page.locator('#robby-board').evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);}
  await page.locator('#robby-board-level').selectOption('23');await expect(page.locator('#robby-board-empty')).toBeVisible();await page.locator('#robby-board-back').click();await expect(page.locator('#robby-journey')).toBeVisible();await page.locator('#robby-level-back').click();
 }
 offline=true;await page.locator('.robby-menu [data-robby-board-open]').click();await expect(page.locator('#robby-board-retry')).toBeVisible();offline=false;await page.locator('#robby-board-retry').click();await expect(page.locator('#robby-board-empty')).toBeVisible();await page.locator('#robby-board-back').click();
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  longList=true;await page.locator('.robby-menu .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');await page.locator('.robby-menu [data-robby-board-open]').click();await expect(page.locator('#robby-board-rows tr')).toHaveCount(100);await page.locator('#robby-shell').evaluate(el=>{el.scrollTop=300;});
  await expect.poll(()=>page.locator('#robby-board .robby-journey-heading').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThanOrEqual(1);await page.locator('#robby-board-back').click();await page.evaluate(()=>document.exitFullscreen());
 }
});
