import {showCatalogRankings} from './catalog-view';
import {test,expect} from './fixtures';
test('empty Robby leaderboard has visible contrasting artwork in both themes',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.pathname.startsWith('/api/v1/games/'))return route.fulfill({json:{entries:[],ownRun:null}});
  return ['localhost','127.0.0.1'].includes(url.hostname)?route.continue():route.abort();
 });
 await page.goto('/de/');await showCatalogRankings(page);
 const board=page.locator('[data-catalog-board][data-game=robby]');
 const empty=board.locator('[data-leaderboard-empty]'),art=empty.locator('.catalog-empty-art svg');
 await expect(empty).toBeVisible();await expect(art).toBeVisible();
 const select=board.locator('[data-catalog-level]');
 await expect(select.locator('optgroup')).toHaveCount(10);
 await select.focus();await expect(select).toHaveCSS('outline-style','solid');
 await select.press('ArrowDown');await expect(select).toHaveValue('1');
 await expect(board).not.toHaveAttribute('aria-busy','true');
 await expect(art).toHaveAttribute('data-robby-artwork','');
 for(const theme of ['light','dark']){
  await page.locator('html').evaluate((el,theme)=>el.dataset.theme=theme,theme);
  const colours=await art.evaluate(el=>({background:getComputedStyle(el.querySelector('rect[fill="var(--accent-soft)"]')!).fill,lines:getComputedStyle(el.querySelector('g')!).stroke}));
  expect(colours.lines).not.toBe(colours.background);expect(colours.lines).not.toBe('none');
  const box=await art.boundingBox();expect(box!.width).toBeGreaterThan(80);expect(box!.height).toBeGreaterThan(80);
  await board.screenshot({path:info.outputPath('robby-dropdown-'+theme+'.png')});
 }
 await expect(empty.locator('a')).toHaveAttribute('href','/de/jacktools-robby-quest/');
 await board.locator('[data-catalog-period=all]').click();await expect(empty).toBeVisible();await expect(art).toBeVisible();
});
