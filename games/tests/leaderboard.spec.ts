import {test,expect} from './fixtures';
const api='**/api/v1/games/racer/**';
const mine='aaaaaaaa-0000-0000-0000-000000000001';
test('leaderboard filters, unavailable notice, empty state and anonymous neon table',async({page},info)=>{
 test.setTimeout(120000);await page.emulateMedia({reducedMotion:'reduce'});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));let fail=true;const requests:string[]=[];
 await page.route(api,async route=>{
  const url=new URL(route.request().url());requests.push(url.searchParams.get('period')||'');
  if(fail){await route.fulfill({status:503,json:{error:'racer_disabled'}});return;}
  const empty=url.searchParams.get('period')==='month';
  await route.fulfill({json:{entries:empty?[]:[{rank:1,points:128450,distanceMm:18400000,checkpoints:9,elapsedMs:180000,isOwn:false},{rank:2,points:119200,distanceMm:17100000,checkpoints:8,elapsedMs:170000,isOwn:false}],ownRun:null}});
 });
 await page.goto('/de/jacktools-racer/');
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await expect(page.locator('#race-leaderboard')).toHaveAttribute('open','');
 const main=await page.locator('.race-menu-primary').boundingBox(),side=await page.locator('.race-menu-secondary').boundingBox();
 if(info.project.name==='desktop'){expect(side!.x).toBeGreaterThan(main!.x+main!.width);expect(Math.abs(side!.y-main!.y)).toBeLessThan(2);}
 else expect(side!.y).toBeGreaterThanOrEqual(main!.y+main!.height);
 await expect(page.locator('.race-menu-secondary #race-driving-story')).toHaveCount(1);await expect(page.locator('.race-menu-secondary #race-personal-bests')).toHaveCount(1);
 await expect(page.locator('#race-board-status')).toHaveText('Die Ranglistenwerte können aktuell nicht geladen werden.');
 await expect(page.locator('#race-board-retry')).toHaveCount(0);fail=false;await page.locator('[data-board-period=all]').click();await expect(page.locator('#race-board-rows tr')).toHaveCount(2);await expect(page.locator('#race-board-retry')).toHaveCount(0);
 await page.locator('[data-board-period=week]').click();await expect(page.locator('[data-board-period=week]')).toHaveAttribute('aria-pressed','true');await expect.poll(()=>requests.at(-1)).toBe('week');
 await page.locator('[data-board-period=month]').click();await expect(page.locator('#race-leaderboard [data-leaderboard-empty]')).toBeVisible();
 await page.locator('#race-leaderboard').screenshot({path:info.outputPath('leaderboard-empty.png')});
 await page.locator('[data-board-period=all]').click();await expect(page.locator('#race-board-rows tr')).toHaveCount(2);await expect(page.locator('#race-board-retry')).toHaveCount(0);
 await expect(page.locator('#race-submit-section')).toBeHidden();
 await page.locator('.race-overlay-card').evaluate(el=>el.scrollTop=0);
 await page.locator('.race-overlay-card').screenshot({path:info.outputPath('leaderboard-menu.png')});
 await page.locator('#race-leaderboard').screenshot({path:info.outputPath('leaderboard.png')});
 expect(await page.locator('#race-leaderboard').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(errors).toEqual([]);expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);
});
test('only explicit finish submission publishes, retries retain ticket, own rank can exceed Top 100',async({page},info)=>{
 test.skip(info.project.name==='mobile','Full run lifecycle once on desktop; responsive board tested in both projects.');test.setTimeout(240000);
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=callback=>raf(time=>callback(time*25));
 });
 let tickets=0,submissions=0,fail=true;const bodies:unknown[]=[];
 await page.route(api,async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.pathname.endsWith('/tickets/')){tickets++;await route.fulfill({status:201,json:{ticket:'a'.repeat(64),expiresIn:86400}});return;}
  if(url.pathname.endsWith('/preview/')){await route.fulfill({json:{rank:124,entries:[{rank:122,points:20,distanceMm:1000,isOwn:false},{rank:123,points:10,distanceMm:1000,isOwn:false},{rank:124,points:0,distanceMm:0,isOwn:true}]}});return;}
  if(url.pathname.endsWith('/runs/')){
   submissions++;bodies.push(req.postDataJSON());if(fail){await route.fulfill({status:503,json:{error:'database_busy'}});return;}
   await route.fulfill({status:201,json:{runId:mine}});return;
  }
  await route.fulfill({json:{entries:[{rank:1,points:5000,distanceMm:6000000,checkpoints:3,elapsedMs:80000,isOwn:false}],ownRun:url.searchParams.get('ownRun')===mine?{rank:124,points:0,distanceMm:0,checkpoints:0,elapsedMs:45000,isOwn:true}:null}});
 });
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});expect(tickets).toBe(0);
 await page.locator('#race-start').click();
 await expect(shell).toHaveAttribute('data-state','finished',{timeout:180000});
 expect(tickets).toBe(1);expect(submissions).toBe(0);
 await expect(page.locator('#race-rank-dialog')).toBeVisible();await expect(page.locator('#race-preview-rank')).toHaveText('#124');
 await page.locator('#race-rank-cancel').click();expect(submissions).toBe(0);
 await expect(page.locator('#race-submit-run')).toBeEnabled();await page.locator('#race-submit-run').click();await page.locator('#race-rank-publish').click();
 await expect(page.locator('#race-rank-submit-status')).toContainText('erneut versuchen');await expect(page.locator('#race-rank-publish')).toBeEnabled();
 fail=false;await page.locator('#race-rank-publish').click();await expect(page.locator('#race-submit-section')).toBeHidden();await expect(page.locator('[data-game-toast]')).toHaveText('Lauf eingetragen');await expect(page.locator('[data-game-toast]')).toBeVisible();
 await expect(page.locator('#race-board-own')).toContainText('#124');expect(bodies[0]).toEqual(bodies[1]);
 const sent=bodies[0] as {ticket:string;result:{points:number;elapsedMs:number}};expect(sent.ticket).toBe('a'.repeat(64));expect(sent.result.points).toBe(0);expect(sent.result.elapsedMs).toBe(45000);
 await page.locator('#race-leaderboard').screenshot({path:info.outputPath('leaderboard-own-run.png')});
 await page.locator('#race-restart').click();await expect(page.locator('#race-submit-section')).toBeHidden();await expect.poll(()=>tickets).toBe(2);
});
