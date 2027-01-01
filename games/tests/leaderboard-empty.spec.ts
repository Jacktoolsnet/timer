import {showCatalogRankings} from './catalog-view';
import {test,expect} from './fixtures';
const titles={de:'Die Pole Position wartet auf dich',en:'Pole position is waiting for you',es:'La pole position te espera',fr:'La pole position vous attend'};
test('empty catalogue has a localized SVG invitation, correct action and no error/loader overlap',async({page},info)=>{
 test.setTimeout(90000);
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');await showCatalogRankings(page);const board=page.locator('[data-catalog-board][data-game=racer]'),empty=board.locator('[data-leaderboard-empty]');
  await expect(empty).toBeVisible();await expect(empty.locator('h3')).toHaveText(titles[lang]);
  await expect(empty.locator('svg.empty-grid-art')).toHaveAttribute('aria-hidden','true');
  await expect(empty.getByRole('link')).toHaveAttribute('href','/'+lang+'/jacktools-racer-modes/');
  await expect(board.locator('[data-catalog-table]')).toBeHidden();await expect(board.locator('[data-catalog-retry]')).toHaveCount(0);
  await expect(board).not.toHaveAttribute('aria-busy','true');
  if(lang==='de'){
   await expect(empty.locator('p')).toHaveText('Fahre eine Runde und veröffentliche deinen Lauf.');
   for(const theme of ['light','dark']){
    await page.locator('html').evaluate((el,theme)=>el.setAttribute('data-theme',theme),theme);
    await empty.scrollIntoViewIfNeeded();await board.screenshot({path:info.outputPath('empty-'+theme+'.png')});
   }
  }
  expect(await empty.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.locator('[data-game=racer] [data-leaderboard-empty] a').click();await expect(page).toHaveURL('/fr/jacktools-racer-modes/');
});
test('empty invitation fades out during reload; failure is not presented as an empty leaderboard',async({page})=>{
 let fail=false;await page.route('**/api/v1/games/racer/**',r=>r.fulfill(fail?{status:503,json:{error:'unavailable'}}:{json:{entries:[],ownRun:null}}));
 await page.goto('/de/');await showCatalogRankings(page);const board=page.locator('[data-catalog-board][data-game=racer]'),empty=board.locator('[data-leaderboard-empty]');
 await expect(empty).toBeVisible();const before=(await board.boundingBox())!.height;fail=true;
 await board.locator('[data-catalog-period=week]').click();await expect(empty).toHaveAttribute('inert','');
 await expect(empty).toHaveCSS('opacity','0');await expect(board.locator('.results-loader')).toHaveCSS('opacity','1');
 await expect(board.locator('[data-catalog-status]')).toHaveText('Die Ranglistenwerte können aktuell nicht geladen werden.');await expect(empty).toBeHidden();
 expect(Math.abs((await board.boundingBox())!.height-before)).toBeLessThan(2);
 await expect(board.locator('[data-catalog-retry]')).toHaveCount(0);fail=false;await board.locator('[data-catalog-period=today]').click();await expect(empty).toBeVisible();await expect(empty).not.toHaveAttribute('inert','');
});
for(const route of ['jacktools-racer-circuit','jacktools-racer-speedway'])test(route+' boards show the shared compact invitation, switch to results and distinguish errors',async({page},info)=>{
 test.setTimeout(120000);await page.emulateMedia({reducedMotion:'reduce'});const errors:string[]=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await page.route('**/api/v1/games/racer/**',async r=>{
  const period=new URL(r.request().url()).searchParams.get('period');
  await r.fulfill(period==='month'?{status:503,json:{error:'unavailable'}}:{json:{entries:period==='today'?[{rank:1,points:10000,distanceMm:12000000,checkpoints:3,elapsedMs:160000,isOwn:false}]:[],ownRun:null}});
 });
 await page.goto('/de/'+route+'/');await expect(page.locator('#circuit-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  const board=page.locator('#circuit-board'),empty=board.locator('[data-leaderboard-empty]');await board.locator('summary').click();
  await expect(empty).toBeVisible();await expect(empty.locator('h3')).toHaveText(titles.de);await expect(empty.locator('a')).toHaveCount(0);
  await board.screenshot({path:info.outputPath(route+'-empty.png')});
  await board.locator('[data-period=today]').click();await expect(board.locator('ol li')).toHaveCount(1);await expect(empty).toBeHidden();
  await board.locator('[data-period=month]').click();await expect(board.locator('#circuit-board-status')).toHaveText('Die Ranglistenwerte können aktuell nicht geladen werden.');await expect(empty).toBeHidden();
  await board.locator('[data-period=week]').click();await expect(empty).toBeVisible();await expect(board.locator('ol')).toBeHidden();
 expect(errors).toEqual([]);
});
