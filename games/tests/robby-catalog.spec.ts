import {showCatalogRankings} from './catalog-view';
import {test,expect} from './fixtures';
import {leaderboardCopy} from '../src/lib/leaderboard-copy';
import {ROBBY_LEVEL_COUNT} from '../src/lib/robby-expansion-levels';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
for(const lang of ['de','en','es','fr'] as const){
 test(lang+': Robby catalogue shows per-level read-only scores with text below the image',async({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  const requests:URL[]=[];let fail=false;
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.pathname.startsWith('/api/v1/games/')){
    expect(route.request().method()).toBe('GET');
    if(url.pathname.includes('/robby/')){
     requests.push(url);
     if(fail)return route.fulfill({status:503,json:{error:'unavailable'}});
     const entries=url.searchParams.get('track')==='level-02'?[]:[{rank:1,points:1000,steps:42,elapsedMs:18000,isOwn:false}];
     return route.fulfill({json:{entries,ownRun:null}});
    }
    return route.fulfill({json:{entries:[],ownRun:null}});
   }
   return ['127.0.0.1','localhost'].includes(url.hostname)?route.continue():route.abort();
  });
  await page.goto('/'+lang+'/');await showCatalogRankings(page);
  const tile=page.getByRole('article',{name:'JackTools Robby Quest'}),board=tile.locator('[data-catalog-board][data-game=robby]');
  const select=board.locator('select');
  await expect(select.locator('option')).toHaveCount(ROBBY_LEVEL_COUNT);
  await expect(select.locator('option').first()).toHaveText('01 · '+robbyCampaignCopy(lang).titles[0]);
  await expect(board.locator('tbody tr')).toHaveCount(1);
  await expect(board.locator('tbody td').nth(2)).toHaveText('42');
  await expect(board.locator('tbody td').nth(3)).toHaveText(lang==='en'?'18.00 s':'18,00 s');
  expect(requests[0].searchParams.get('track')).toBe('level-01');
  const image=(await tile.locator('figure').boundingBox())!,text=(await tile.locator('.game-tile-copy').boundingBox())!,stats=(await board.boundingBox())!;
  expect(text.y).toBeGreaterThanOrEqual(image.y+image.height-1);
  if(info.project.name==='desktop')expect(stats.x).toBeGreaterThanOrEqual(text.x+text.width-1);
  else expect(stats.y).toBeGreaterThanOrEqual(text.y+text.height-1);
  await select.selectOption('1');await expect(board.locator('[data-leaderboard-empty]')).toBeVisible();await expect(board.locator('[data-catalog-table]')).toBeHidden();
  await expect(board.locator('[data-leaderboard-empty] [data-robby-artwork]')).toBeVisible();
  await board.locator('[data-catalog-period=all]').click();await expect(board).not.toHaveAttribute('aria-busy','true');
  expect(requests.at(-1)!.searchParams.get('period')).toBe('all');expect(requests.at(-1)!.searchParams.get('track')).toBe('level-02');
  fail=true;await select.selectOption('2');await expect(board.locator('[data-catalog-status]')).toHaveText(leaderboardCopy[lang].leaderboardError);await expect(board.locator('[data-catalog-retry]')).toHaveCount(0);
  fail=false;await board.locator('[data-catalog-period=week]').click();await expect(board.locator('tbody tr')).toHaveCount(1);
  await select.selectOption(String(ROBBY_LEVEL_COUNT-1));await expect(board).not.toHaveAttribute('aria-busy','true');
  expect(requests.at(-1)!.searchParams.get('track')).toBe('level-100');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de')await tile.screenshot({path:info.outputPath('robby-catalog.png')});
 });
}
