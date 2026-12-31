import {test,expect} from './fixtures';
import {jackdokuCopy} from '../src/lib/jackdoku-copy';
import {dokuBoardCopy} from '../src/lib/doku-board-copy';
import {colorSchemes} from '../src/lib/engine';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/v1/games/**',route=>route.fulfill({json:{entries:[],ownRun:null}}));
});

test('JackDoku catalogue omits the ranking explanation in all languages and uses decorative inline artwork',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');const tile=page.locator('[data-catalog-board][data-game=doku]');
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
  await expect(empty.locator('a')).toHaveAttribute('href','/'+lang+'/jackdoku/');
 }
});

test('empty Sudoku illustration follows all eight palettes and both brightness modes without overflowing',async({page},info)=>{
 await page.goto('/de/');const tile=page.locator('[data-catalog-board][data-game=doku]');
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
  const query=new URL(route.request().url()).searchParams,track=query.get('track');calls.push({track,period:query.get('period')});
  if(track==='hard')await new Promise(resolve=>setTimeout(resolve,700));
  await route.fulfill({json:{entries:[{rank:1,elapsedMs:track==='medium'?120000:60000,checks:0,hints:0,tier:0,isOwn:false}],ownRun:null}});
 });
 await page.goto('/de/');const tile=page.locator('[data-catalog-board][data-game=doku]');await tile.scrollIntoViewIfNeeded();
 await expect(tile.locator('[data-catalog-table]')).toBeVisible();const hard=tile.locator('[data-catalog-difficulty=hard]'),medium=tile.locator('[data-catalog-difficulty=medium]');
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
