import {test,expect} from '@playwright/test';
test('catalogue shows read-only top ten, periods, errors, empty state and localized game info',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 const requests:string[]=[];
 await page.route('**/api/v1/games/racer/**',async route=>{
  expect(route.request().method()).toBe('GET');
  const url=new URL(route.request().url());requests.push(url.searchParams.get('period')!);
  if(url.searchParams.get('period')==='week'){await route.fulfill({status:503,json:{error:'unavailable'}});return;}
  const entries=url.searchParams.get('period')==='all'?[]:Array.from({length:15},(_,i)=>({rank:i+1,points:15000-i*100,distanceMm:10000000-i*1000,checkpoints:4,elapsedMs:100000,isOwn:false}));
  await route.fulfill({json:{entries,ownRun:null}});
 });
 await page.goto('/de/');
 const board=page.locator('[data-catalog-board]');
 await expect(board.locator('tbody tr')).toHaveCount(10);
 expect(await board.locator('tbody td').first().evaluate(el=>parseFloat(getComputedStyle(el).paddingTop))).toBeGreaterThan(5);
 await expect(page.locator('.games-about')).toHaveCount(0);
 const more=page.getByRole('link',{name:'Mehr Infos'});await expect(more).toHaveAttribute('href','/de/jacktools-racer-info/');
 await expect(board.locator('[data-catalog-period]')).toHaveCount(3);
 await board.getByRole('button',{name:'Diese Woche',exact:true}).click();
 await expect(board.locator('[data-catalog-status]')).toHaveText('Bestenliste gerade nicht erreichbar.');
 await expect(board.getByRole('button',{name:'Erneut laden'})).toBeVisible();
 await board.getByRole('button',{name:'Gesamt',exact:true}).click();
 await expect(board.locator('[data-leaderboard-empty]')).toBeVisible();
 await expect(board.locator('[data-empty-title]')).toHaveText('Die Pole Position wartet auf dich');
 await expect(board.locator('[data-catalog-table]')).toBeHidden();
 await board.getByRole('button',{name:'Heute',exact:true}).click();await expect(board.locator('tbody tr')).toHaveCount(10);
 expect(requests).toEqual(['today','week','all','today']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.screenshot({path:info.outputPath('catalogue.png'),fullPage:true});
 await more.click();await expect(page.getByRole('heading',{level:1})).toHaveText('JackTools Racer');
 await expect(page.getByRole('heading',{name:'Checkpoints, Punkte & Bonusstreifen'})).toBeVisible();
 await expect(page.locator('.info-sections')).toContainText('2 Sekunden');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('game-info.png'),fullPage:true});
 for(const lang of ['en','es','fr']){
  await page.goto('/'+lang+'/jacktools-racer-info/');await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('.info-sections section')).toHaveCount(7);
 }
});
test('period spinner lasts at least two seconds and awaits slow data without layout jumps or navigation',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 let releaseWeek:()=>void=()=>{},weekCalls=0;
 const weekReady=new Promise<void>(resolve=>{releaseWeek=resolve;});
 await page.addInitScript(()=>{
  const original=Element.prototype.animate;
  (window as any).resultFades=0;
  Element.prototype.animate=function(...args:Parameters<typeof original>){
   if(this.hasAttribute('data-catalog-table'))(window as any).resultFades++;
   return original.apply(this,args);
  };
 });
 await page.route('**/api/v1/games/racer/**',async route=>{
  const period=new URL(route.request().url()).searchParams.get('period');
  if(period==='week'){weekCalls++;await weekReady;}
  const entries=period==='all'?[]:Array.from({length:period==='week'?3:10},(_,i)=>({rank:i+1,points:(period==='week'?20000:10000)-i,distanceMm:10000000,checkpoints:3,elapsedMs:100000,isOwn:false}));
  await route.fulfill({json:{entries,ownRun:null}});
 });
 await page.goto('/de/');const board=page.locator('[data-catalog-board]'),table=board.locator('[data-catalog-table]');
 await expect(board.locator('tbody tr')).toHaveCount(10);await board.scrollIntoViewIfNeeded();
 const before=await board.boundingBox();const footer=await page.locator('.site-footer').boundingBox();
 const navigationCount=await page.evaluate(()=>performance.getEntriesByType('navigation').length);
 await board.getByRole('button',{name:'Diese Woche',exact:true}).click();
 await expect(board).toHaveAttribute('aria-busy','true');await expect(table).toBeVisible();
 await expect(board.locator('tbody tr')).toHaveCount(10);
 expect(Math.abs((await board.boundingBox())!.height-before!.height)).toBeLessThan(2);
 expect(Math.abs((await page.locator('.site-footer').boundingBox())!.y-footer!.y)).toBeLessThan(2);
 await page.waitForTimeout(2100);await expect(board.locator('.results-loader')).toHaveCSS('opacity','1');
 await expect(board).toHaveAttribute('aria-busy','true');
 await board.screenshot({path:info.outputPath('centered-spinner.png')});
 releaseWeek();await expect(board.locator('tbody tr')).toHaveCount(3);await expect(board).not.toHaveAttribute('aria-busy','true');
 expect(Math.abs((await board.boundingBox())!.height-before!.height)).toBeLessThan(2);
 await board.getByRole('button',{name:'Diese Woche',exact:true}).click();expect(weekCalls).toBe(1);
 const fastLoadStarted=Date.now();
 await board.getByRole('button',{name:'Gesamt',exact:true}).click();
 await page.waitForTimeout(1000);await expect(board.locator('.results-loader')).toHaveCSS('opacity','1');
 await expect(board).toHaveAttribute('aria-busy','true');
 await expect(board.locator('[data-leaderboard-empty]')).toBeVisible();
 await expect(board.locator('[data-empty-title]')).toHaveText('Die Pole Position wartet auf dich');
 await expect(table).toBeHidden();
 expect(Date.now()-fastLoadStarted).toBeGreaterThanOrEqual(1950);
 await expect(board.locator('[data-leaderboard-empty]')).toBeVisible();
 await expect(board.locator('[data-empty-title]')).toHaveText('Die Pole Position wartet auf dich');
 expect(Math.abs((await board.boundingBox())!.height-before!.height)).toBeLessThan(2);
 expect(await page.evaluate(()=>performance.getEntriesByType('navigation').length)).toBe(navigationCount);
 expect(await page.evaluate(()=>(window as any).resultFades)).toBeGreaterThanOrEqual(2);
});
