import {showCatalogRankings} from './catalog-view';
import {test,expect} from './fixtures';
import {jackdokuCopy} from '../src/lib/jackdoku-copy';
import {dokuDailyCopy} from '../src/lib/doku-daily-copy';
import {dokuBoardCopy} from '../src/lib/doku-board-copy';
import {colorSchemes} from '../src/lib/engine';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/v1/games/**',route=>route.fulfill({json:route.request().url().includes('/doku/daily/')?{day:'2026-12-31',difficulty:'medium',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}:{entries:[],ownRun:null}}));
});

test('JackDoku catalogue omits the ranking explanation in all languages and uses decorative inline artwork',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');await showCatalogRankings(page);const tile=page.locator('[data-catalog-board][data-game=doku]');
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).not.toContainText(dokuBoardCopy(lang).rule);
  await expect(tile.locator('button[data-catalog-difficulty]')).toHaveCount(3);
  await expect(tile.locator('select')).toHaveCount(0);
  await expect(tile.locator('[data-catalog-difficulty]')).toHaveText(['easy','medium','hard'].map(d=>jackdokuCopy[lang][d as 'easy'|'medium'|'hard']));
  await expect(tile.locator('[data-catalog-difficulty=easy]')).toHaveAttribute('aria-pressed','true');
  const empty=tile.locator('[data-leaderboard-empty]');await expect(empty).toBeVisible();
  await expect(empty.locator('[data-doku-artwork]')).toBeVisible();
  await expect(empty.locator('img')).toHaveCount(0);
  await expect(empty.locator('.catalog-empty-art')).toHaveAttribute('aria-hidden','true');
  await expect(empty.locator('a')).toHaveAttribute('href','/'+lang+'/jackdoku/?mode=daily');
  await expect(tile.locator('[data-catalog-doku-mode=daily]')).toHaveText(dokuDailyCopy(lang).daily);
  await expect(tile.locator('[data-catalog-doku-mode=random]')).toHaveText(dokuDailyCopy(lang).free);
  await expect(tile.locator('[data-catalog-doku-mode=daily]')).toHaveAttribute('aria-pressed','true');
  await expect(tile.locator('[data-catalog-periods]')).toBeHidden();await expect(tile.locator('[data-catalog-doku-difficulties]')).toBeHidden();
 }
});

test('empty Sudoku illustration follows all eight palettes and both brightness modes without overflowing',async({page},info)=>{
 await page.goto('/de/');await showCatalogRankings(page);const tile=page.locator('[data-catalog-board][data-game=doku]');
 await tile.scrollIntoViewIfNeeded();const art=tile.locator('[data-doku-artwork]');await expect(art).toBeVisible();
 const accents=new Set<string>();
 for(const theme of ['light','dark'])for(const palette of colorSchemes){
  await page.evaluate(({theme,palette})=>{document.documentElement.dataset.themeMode=theme;document.documentElement.dataset.theme=theme;document.documentElement.dataset.palette=palette;},{theme,palette});
  const colours=await art.evaluate(svg=>({stroke:getComputedStyle(svg.querySelector('g')!).stroke,accent:getComputedStyle(svg.parentElement!).color,stone:getComputedStyle(svg.querySelector('circle')!).fill,surface:getComputedStyle(svg.querySelector('rect')!).fill}));
  expect(colours.stroke).toBe(colours.accent);expect(colours.stroke).not.toBe('none');
  expect(colours.stone).not.toBe(colours.surface);accents.add(colours.stroke);
  const box=(await art.boundingBox())!,wrapper=(await tile.boundingBox())!;
  expect(box.width).toBeGreaterThan(150);expect(box.x).toBeGreaterThanOrEqual(wrapper.x);expect(box.x+box.width).toBeLessThanOrEqual(wrapper.x+wrapper.width+1);
  if(palette==='blue'&&theme==='light'||palette==='violet'&&theme==='dark')await tile.screenshot({path:info.outputPath(`doku-empty-${theme}.png`)});
 }
 expect(accents.size).toBe(16);
});

test('difficulty buttons load the matching board, preserve the period and ignore stale responses',async({page},info)=>{
 const calls:{track:string|null;period:string|null}[]=[];
 await page.route('**/api/v1/games/doku/**',async route=>{
  const url=new URL(route.request().url());if(url.pathname.endsWith('/daily/')){await route.fulfill({json:{day:'2026-12-31',difficulty:'medium',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}});return;}
  const query=url.searchParams,track=query.get('track');calls.push({track,period:query.get('period')});
  if(track==='hard')await new Promise(resolve=>setTimeout(resolve,700));
  await route.fulfill({json:{entries:[{rank:1,elapsedMs:track==='medium'?120000:60000,checks:0,hints:0,tier:0,isOwn:false}],ownRun:null}});
 });
 await page.goto('/de/');await showCatalogRankings(page);const tile=page.locator('[data-catalog-board][data-game=doku]');await tile.scrollIntoViewIfNeeded();
 await tile.locator('[data-catalog-doku-mode=random]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();const hard=tile.locator('[data-catalog-difficulty=hard]'),medium=tile.locator('[data-catalog-difficulty=medium]');
 await hard.click();await medium.focus();await page.keyboard.press('Space');
 await expect(medium).toHaveAttribute('aria-pressed','true');await expect(hard).toHaveAttribute('aria-pressed','false');
 await expect(tile).not.toHaveAttribute('aria-busy','true');await expect(tile.locator('tbody')).toContainText('2:00,00');
 expect(calls.at(-1)).toEqual({track:'medium',period:'today'});
 const count=calls.length;await medium.click();expect(calls.length).toBe(count);
 await tile.locator('[data-catalog-period=week]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');expect(calls.at(-1)).toEqual({track:'medium',period:'week'});
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});await tile.scrollIntoViewIfNeeded();
  const boxes=await tile.locator('[data-catalog-difficulty]').evaluateAll(buttons=>buttons.map(button=>{const box=button.getBoundingClientRect();return {x:box.x,y:box.y,width:box.width,height:box.height};}));
  expect(boxes).toHaveLength(3);for(const box of boxes){expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);expect(box.y).toBeCloseTo(boxes[0].y,0);}
 }
 await tile.screenshot({path:info.outputPath('doku-difficulty-buttons.png')});
});

test('catalogue defaults to the server daily Top 10 and remembers free-play filters independently',async({page},info)=>{
 const calls:{path:string;query:Record<string,string>}[]=[];let day='2026-12-31';
 await page.route('**/api/v1/games/doku/**',async route=>{
  expect(route.request().method()).toBe('GET');const url=new URL(route.request().url());calls.push({path:url.pathname,query:Object.fromEntries(url.searchParams)});
  if(url.pathname.endsWith('/daily/')){await route.fulfill({json:{day,difficulty:'medium',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}});return;}
  await route.fulfill({json:{entries:Array.from({length:15},(_,i)=>({rank:i+1,elapsedMs:(url.searchParams.get('mode')==='daily'?60000:120000)+i*1000,checks:i>=4?1:0,hints:i>=8?1:0,tier:i<4?0:i<8?1:2,isOwn:false})),ownRun:null}});
 });
 await page.goto('/de/');await showCatalogRankings(page);const tile=page.locator('[data-catalog-board][data-game=doku]');await tile.scrollIntoViewIfNeeded();await expect(tile.locator('[data-catalog-table]')).toBeVisible();
 await expect(tile).toHaveAttribute('data-catalog-mode','daily');await expect(tile.locator('[data-catalog-doku-mode=daily]')).toHaveAttribute('aria-pressed','true');
 expect(calls.at(-1)!.query).toMatchObject({mode:'daily',day,track:'medium',period:'all'});await expect(tile.locator('tbody tr')).toHaveCount(10);await expect(tile.locator('tbody th')).toHaveCount(0);for(const group of dokuBoardCopy('de').groups)await expect(tile.locator('tbody')).not.toContainText(group);await expect(tile.locator('tbody')).toContainText('🥇 1');
 await expect(tile.locator('[data-catalog-periods]')).toBeHidden();await expect(tile.locator('[data-catalog-doku-difficulties]')).toBeHidden();await expect(tile.locator('.eyebrow')).toHaveText('Tagesbestenliste');
 const navigationCount=await page.evaluate(()=>performance.getEntriesByType('navigation').length);
 await tile.locator('[data-catalog-doku-mode=random]').click();await expect(tile.locator('[data-catalog-table]')).toBeVisible();await expect(tile).not.toHaveAttribute('aria-busy','true');
 await expect(tile.locator('tbody tr')).toHaveCount(10);await expect(tile.locator('tbody th')).toHaveCount(0);for(const group of dokuBoardCopy('de').groups)await expect(tile.locator('tbody')).not.toContainText(group);
 expect(calls.at(-1)!.query).toMatchObject({mode:'random',track:'easy',period:'today'});expect(calls.at(-1)!.query.day).toBeUndefined();
 await expect(tile.locator('[data-catalog-periods]')).toBeVisible();await expect(tile.locator('[data-catalog-doku-difficulties]')).toBeVisible();
 await tile.locator('[data-catalog-difficulty=hard]').click();await tile.locator('[data-catalog-period=week]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');expect(calls.at(-1)!.query).toMatchObject({mode:'random',track:'hard',period:'week'});
 day='2027-01-01';await tile.locator('[data-catalog-doku-mode=daily]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');expect(calls.at(-1)!.query).toMatchObject({mode:'daily',day,track:'medium',period:'all'});
 await expect(tile.locator('[data-catalog-periods]')).toBeHidden();await tile.screenshot({path:info.outputPath('catalogue-daily-top10.png')});
 await tile.locator('[data-catalog-doku-mode=random]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');
 await expect(tile.locator('[data-catalog-difficulty=hard]')).toHaveAttribute('aria-pressed','true');await expect(tile.locator('[data-catalog-period=week]')).toHaveAttribute('aria-pressed','true');
 expect(calls.at(-1)!.query).toMatchObject({mode:'random',track:'hard',period:'week'});expect(await page.evaluate(()=>performance.getEntriesByType('navigation').length)).toBe(navigationCount);
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});await tile.scrollIntoViewIfNeeded();
  const boxes=await tile.locator('[data-catalog-doku-mode]').evaluateAll(buttons=>buttons.map(button=>{const b=button.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};}));
  expect(boxes).toHaveLength(2);for(const box of boxes){expect(box.h).toBeGreaterThanOrEqual(44);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.w).toBeLessThanOrEqual(width);expect(box.y).toBeCloseTo(boxes[0].y,0);}
 }
});

test('late daily definitions cannot replace free play and daily failures never masquerade as an empty list',async({page})=>{
 let fail=false;const calls:string[]=[];
 await page.route('**/api/v1/games/doku/**',async route=>{
  const url=new URL(route.request().url());calls.push(url.href);
  if(url.pathname.endsWith('/daily/')){
   const failed=fail;await new Promise(r=>setTimeout(r,700));await route.fulfill(failed?{status:503,json:{error:'unavailable'}}:{json:{day:'2026-12-31',difficulty:'hard',seed:42,ruleset:'sudoku-v1',timezone:'Europe/Berlin'}});return;
  }
  await route.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.goto('/de/');await showCatalogRankings(page);const tile=page.locator('[data-catalog-board][data-game=doku]');await expect.poll(()=>calls.filter(url=>new URL(url).pathname.endsWith('/daily/')).length).toBe(1);
 await tile.locator('[data-catalog-doku-mode=random]').click();await expect(tile.locator('[data-leaderboard-empty]')).toBeVisible();await expect(tile).toHaveAttribute('data-catalog-mode','random');
 expect(calls.some(url=>new URL(url).searchParams.get('mode')==='daily')).toBe(false);await expect(tile.locator('[data-leaderboard-empty] a')).toHaveAttribute('href','/de/jackdoku/');
 fail=true;await tile.locator('[data-catalog-doku-mode=daily]').click();await expect(tile).not.toHaveAttribute('aria-busy','true');await expect(tile.locator('[data-catalog-status]')).toHaveText('Die Ranglistenwerte können aktuell nicht geladen werden.');await expect(tile.locator('[data-leaderboard-empty]')).toBeHidden();await expect(tile.locator('[data-catalog-table]')).toBeHidden();
 await tile.locator('[data-catalog-doku-mode=random]').click();await expect(tile.locator('[data-leaderboard-empty]')).toBeVisible();await expect(tile.locator('[data-catalog-status]')).toHaveText('');
 fail=false;await tile.locator('[data-catalog-doku-mode=daily]').click();await expect(tile.locator('[data-leaderboard-empty]')).toBeVisible();await expect(tile).toHaveAttribute('data-catalog-day','2026-12-31');await expect(tile.locator('[data-leaderboard-empty] a')).toHaveAttribute('href','/de/jackdoku/?mode=daily');
});
