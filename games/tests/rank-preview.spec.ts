import {test,expect} from './fixtures';
test('end-of-run preview is a responsive modal with neighbors, periods, decline and explicit publication',async({page},info)=>{
 let published=0,previews=0;
 await page.route('**/api/v1/games/racer/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path.endsWith('/tickets/')){await route.fulfill({status:201,json:{ticket:'a'.repeat(64)}});return;}
  if(path.endsWith('/preview/')){
   previews++;const body=route.request().postDataJSON();expect(Object.keys(body).sort()).toEqual(['board','distanceMm','period','points']);
   await route.fulfill({json:{rank:71,entries:[69,70,71,72,73].map(rank=>({rank,points:1000+(71-rank)*100,distanceMm:5000000,isOwn:rank===71}))}});return;
  }
  if(path.endsWith('/runs/')){published++;await route.fulfill({status:201,json:{runId:'aaaaaaaa-0000-0000-0000-000000000001'}});return;}
  await route.fulfill({json:{entries:[],ownRun:{rank:71,points:1000,distanceMm:5000000,checkpoints:2,elapsedMs:80000,isOwn:true}}});
 });
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 // Exercise the production menu controller with a finished-run fixture. The full
 // simulation-to-dialog wiring is covered by leaderboard.spec.ts's real run.
 await page.evaluate(async()=>{
  const path='/src/scripts/racer-leaderboard-menu.ts';
  const {createLeaderboardMenu}=await import(path),shell=document.querySelector('#race-shell') as HTMLElement;
  const menu=createLeaderboardMenu(shell,JSON.parse(shell.dataset.copy!));
  menu.start(42);menu.finish({points:1000,distanceMm:5000000,checkpoints:2,elapsedMs:80000,overtakes:1,nearMisses:0,missions:0,collisions:0,maxSpeedKmh:350});
 });
 const dialog=page.locator('#race-rank-dialog');
 await expect(dialog).toBeVisible();await expect(dialog.locator('.race-rank-note,#race-rank-privacy')).toHaveCount(0);await expect(page.locator('#race-preview-rank')).toHaveText('#71');await expect(page.locator('#race-preview-rows tr')).toHaveCount(5);
 await expect(page.locator('#race-preview-rows tr[data-own=true]')).toContainText('Dein Lauf');expect(published).toBe(0);
 await expect(page.locator('#race-rank-cancel')).toBeFocused();
 await page.locator('[data-preview-period=week]').click();await expect(page.locator('[data-preview-period=week]')).toHaveAttribute('aria-pressed','true');await expect.poll(()=>previews).toBe(2);expect(published).toBe(0);
 expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await dialog.screenshot({path:info.outputPath('rank-preview.png')});
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();expect(published).toBe(0);
 await page.locator('#race-submit-run').click();await expect(dialog).toBeVisible();
 await page.locator('#race-rank-cancel').click();await expect(dialog).not.toBeVisible();expect(published).toBe(0);
 await page.locator('#race-submit-run').click();await page.locator('#race-rank-publish').click();
 await expect(dialog).not.toBeVisible();expect(published).toBe(1);await expect(page.locator('#race-board-own')).toContainText('#71');await expect(page.locator('#race-submit-run')).toBeDisabled();
});
