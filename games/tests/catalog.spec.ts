import {showCatalogRankings} from './catalog-view';
import {test,expect} from '@playwright/test';
test('catalogue shows read-only top ten, periods, errors, empty state and localized game info',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 const requests:string[]=[];
 await page.route('**/api/v1/games/racer/**',async route=>{
  expect(route.request().method()).toBe('GET');
  const url=new URL(route.request().url());
  if(url.pathname.endsWith('/recent/')){await route.fulfill({json:{entries:[]}});return;}
  requests.push(url.searchParams.get('period')!);
  if(url.searchParams.get('period')==='week'){await route.fulfill({status:503,json:{error:'unavailable'}});return;}
  const entries=url.searchParams.get('period')==='all'?[]:Array.from({length:15},(_,i)=>({rank:i+1,points:15000-i*100,distanceMm:10000000-i*1000,checkpoints:4,elapsedMs:100000,isOwn:false}));
  await route.fulfill({json:{entries,ownRun:null}});
 });
 await page.goto('/de/');await showCatalogRankings(page);
 const board=page.locator('[data-catalog-board][data-game=racer]');
 await expect(page.getByRole('article',{name:'JackTools Racer'}).locator('[data-catalog-board]')).toHaveCount(1);
 await expect(page.locator('.games-collection > [data-catalog-board]')).toHaveCount(0);
 await expect(page.getByRole('article',{name:'JackInvaders'}).locator('[data-catalog-board][data-game=invaders]')).toHaveCount(1);
 await expect(board.locator('tbody tr')).toHaveCount(10);
 await expect(board.locator('tbody tr').nth(0).locator('td').first()).toHaveText('🥇 1');
 await expect(board.locator('tbody tr').nth(1).locator('td').first()).toHaveText('🥈 2');
 await expect(board.locator('tbody tr').nth(2).locator('td').first()).toHaveText('🥉 3');
 await expect(board.locator('tbody tr').nth(3).locator('td').first()).toHaveText('4');
 const tileBox=(await page.getByRole('article',{name:'JackTools Racer'}).boundingBox())!,boardBox=(await board.boundingBox())!;
 const description=(await page.getByRole('article',{name:'JackTools Racer'}).locator('.game-tile-copy').boundingBox())!;
 if(info.project.name==='desktop'){expect(boardBox.x).toBeGreaterThanOrEqual(description.x+description.width-1);expect(boardBox.width).toBeLessThan(tileBox.width*.55);}
 else{expect(Math.abs(tileBox.width-boardBox.width)).toBeLessThan(3);expect(boardBox.y).toBeGreaterThanOrEqual(description.y+description.height-1);}
 expect(boardBox.y+boardBox.height).toBeLessThanOrEqual(tileBox.y+tileBox.height+1);
 expect(await board.locator('tbody td').first().evaluate(el=>parseFloat(getComputedStyle(el).paddingTop))).toBeGreaterThan(5);
 await expect(page.locator('.games-about')).toHaveCount(0);
 for(const tile of await page.locator('.game-tile').all()){
  await expect(tile.locator('.game-launch svg')).toHaveAttribute('aria-hidden','true');
  await expect(tile.locator('.game-more-info svg')).toHaveAttribute('aria-hidden','true');
  await expect(tile.locator('.game-launch')).toHaveCSS('justify-content',/^(flex-start|flow-start)$/);
  await expect(tile.locator('.game-more-info')).toHaveCSS('justify-content',/^(flex-start|flow-start)$/);
 }

 const more=page.getByRole('article',{name:'JackTools Racer'}).getByRole('link',{name:'Mehr Infos'});await expect(more).toHaveAttribute('href','/de/jacktools-racer-info/');
 await expect(board.locator('[data-catalog-period]')).toHaveCount(3);
 await board.getByRole('button',{name:'Diese Woche',exact:true}).click();
 await expect(board.locator('[data-catalog-status]')).toHaveText('Die Ranglistenwerte können aktuell nicht geladen werden.');
 await expect(board.getByRole('button',{name:'Erneut laden'})).toHaveCount(0);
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
 await page.goto('/de/');await showCatalogRankings(page);const board=page.locator('[data-catalog-board][data-game=racer]'),table=board.locator('[data-catalog-table]');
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

test('Invaders tile has its own localized read-only top ten and independent period controls',async({page},info)=>{
 test.setTimeout(90000);
 await page.emulateMedia({reducedMotion:'reduce'});
 const calls:string[]=[];
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[{rank:1,points:123,distanceMm:10000000,checkpoints:2,elapsedMs:100000,isOwn:false}],ownRun:null}}));
 await page.route('**/api/v1/games/invaders/**',async r=>{
  expect(r.request().method()).toBe('GET');expect(r.request().url()).toContain('/leaderboard/');
  const url=new URL(r.request().url()),period=url.searchParams.get('period');calls.push(period!);
  expect(url.searchParams.get('game')).toBe('jackinvaders');
  if(period==='week'){await r.fulfill({status:503,json:{error:'unavailable'}});return;}
  await r.fulfill({json:{entries:period==='all'?[]:Array.from({length:12},(_,i)=>({rank:i+1,points:25000-i*100,wave:5,kills:140-i,elapsedMs:150000,isOwn:false})),ownRun:null}});
 });
 const emptyTitles={de:'Sei der erste Verteidiger!',en:'Be the first defender!',es:'¡Sé el primer defensor!',fr:'Soyez le premier défenseur !'};
 const waveTitles={de:'Welle',en:'Wave',es:'Oleada',fr:'Vague'};
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');await showCatalogRankings(page);
  const tile=page.getByRole('article',{name:'JackInvaders',exact:true});
  const board=tile.locator('[data-catalog-board][data-game=invaders]');
  const racer=page.locator('[data-catalog-board][data-game=racer]');
  await expect(board.locator('tbody tr')).toHaveCount(10);await expect(racer.locator('tbody tr')).toHaveCount(1);
  for(const [index,rank] of ['🥇 1','🥈 2','🥉 3','4'].entries())await expect(board.locator('tbody tr').nth(index).locator('td').first()).toHaveText(rank);
  await expect(board.locator('h4')).toHaveText('Top 10 · JackInvaders');
  await expect(board.locator('th').nth(2)).toHaveText(waveTitles[lang]);
  await expect(board.locator('tbody tr').first().locator('td').nth(2)).toHaveText('5');
  await expect(board.locator('tbody tr').first().locator('td').nth(3)).toHaveText('140');
  expect(await page.locator('[id]').evaluateAll(els=>new Set(els.map(el=>el.id)).size===els.length)).toBe(true);
  const box=(await tile.boundingBox())!,bb=(await board.boundingBox())!;
  const image=(await tile.locator('figure').boundingBox())!,description=(await tile.locator('.game-tile-copy').boundingBox())!;
  expect(description.y).toBeGreaterThanOrEqual(image.y+image.height-1);
  if(info.project.name==='desktop'){expect(bb.x).toBeGreaterThanOrEqual(description.x+description.width-1);expect(Math.abs(bb.y-image.y)).toBeLessThan(2);}
  else{expect(Math.abs(box.width-bb.width)).toBeLessThan(3);expect(bb.y).toBeGreaterThanOrEqual(description.y+description.height-1);}
  expect(bb.y+bb.height).toBeLessThanOrEqual(box.y+box.height+1);
  await board.locator('[data-catalog-period=all]').click();
  const empty=board.locator('[data-leaderboard-empty]');await expect(empty).toBeVisible();
  await expect(empty.locator('[data-empty-title]')).toHaveText(emptyTitles[lang]);
  await expect(empty.locator('svg')).toHaveCount(1);
  await expect(empty.locator('a')).toHaveAttribute('href','/'+lang+'/jackinvaders/');
  await expect(racer.locator('[data-catalog-period=today]')).toHaveAttribute('aria-pressed','true');
  await expect(racer.locator('tbody tr')).toHaveCount(1);
  if(lang==='de'){
   await board.locator('[data-catalog-period=week]').click();
   await expect(board.locator('[data-catalog-retry]')).toHaveCount(0);await expect(empty).toBeHidden();
   await board.locator('[data-catalog-period=today]').click();await expect(board.locator('tbody tr')).toHaveCount(10);
   await board.screenshot({path:info.outputPath('invaders-catalog-board.png')});
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(calls).toContain('week');
});

test('Invaders More info opens localized full-width information tiles with a header launch action',async({page},info)=>{
 test.setTimeout(90000);
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 const moreLabels={de:'Mehr Infos',en:'More info',es:'Más información',fr:'En savoir plus'};
 const controls={de:'Steuerung & Spielablauf',en:'Controls & gameplay',es:'Controles y dinámica de juego',fr:'Commandes et déroulement'};
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');await showCatalogRankings(page);
  const link=page.getByRole('article',{name:'JackInvaders',exact:true}).getByRole('link',{name:moreLabels[lang],exact:false});
  await expect(link).toHaveAttribute('href','/'+lang+'/jackinvaders-info/');await link.click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('JackInvaders');
  await expect(page.getByRole('heading',{name:controls[lang],exact:true})).toBeVisible();
  await expect(page.locator('.header-launch')).toHaveAttribute('href','/'+lang+'/jackinvaders/');
  await expect(page.locator('.invaders-info .primary')).toHaveCount(0);
  await expect(page.locator('.info-art img')).toHaveAttribute('src','/images/jackinvaders-classic-preview.png');
  await expect(page.locator('.info-sections > section')).toHaveCount(5);
  const grid=page.locator('.info-sections'),width=(await grid.boundingBox())!.width;
  for(const section of await grid.locator(':scope > section').all())expect(Math.abs((await section.boundingBox())!.width-width)).toBeLessThan(2);
  for(const doc of ['privacy','terms','usage'])await expect(page.locator('.game-document-links a[href="/'+lang+'/jackinvaders-'+doc+'/"]')).toHaveCount(1);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://games.jacktools.net/'+lang+'/jackinvaders-info/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de'){
   for(const theme of ['light','dark']){
    await page.locator('html').evaluate((el,theme)=>el.setAttribute('data-theme',theme),theme);
    await page.screenshot({path:info.outputPath('invaders-info-'+theme+'.png'),fullPage:true});
   }
  }
 }
});
