import {test,expect} from './fixtures';
import {CALCU_FIGHTER_ROUTES} from '../src/lib/game-release';
// Default Playwright runs use Astro dev. Static-build checks explicitly set
// these test-only variables and point baseURL at an already built preview.
const built=process.env.GAMES_TEST_STATIC==='true',enabled=!built||process.env.GAMES_TEST_CALCU_FIGHTER==='true';
test('catalog publication is consistent in four languages, including JSON-LD and leaderboard requests',async({page})=>{
 const calls:string[]=[],errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/v1/games/**',async route=>{if(route.request().url().includes('/calcu-fighter/'))calls.push(route.request().url());await route.fulfill({status:503,json:{error:'offline'}});});
 for(const lang of ['en','de','es','fr']){
  const response=await page.goto('/'+lang+'/');expect(response?.status()).toBe(200);await expect(page.locator('.games-collection>article')).toHaveCount(enabled?5:4);
  await expect(page.getByRole('article',{name:'JackTools CalcuFighter',exact:true})).toHaveCount(enabled?1:0);await expect(page.locator('[data-fighter-catalog]')).toHaveCount(enabled?1:0);
  const schema=await page.locator('script[type="application/ld+json"]').evaluateAll(scripts=>scripts.map(script=>JSON.parse(script.textContent!)).find(s=>s['@type']==='CollectionPage'));
  expect(schema.mainEntity.numberOfItems).toBe(enabled?5:4);expect(schema.mainEntity.itemListElement).toHaveLength(enabled?5:4);
  await page.waitForTimeout(100);
 }
 if(!enabled)expect(calls).toEqual([]);expect(errors).toEqual([]);
});
test('direct translated game/document URLs follow publication and available games remain reachable',async({page,request})=>{
 for(const lang of ['en','de','es','fr'])for(const route of CALCU_FIGHTER_ROUTES){const response=await request.get('/'+lang+'/'+route+'/');expect(response.status(),lang+'/'+route).toBe(enabled?200:404);}
 for(const route of ['jacktools-racer','jackinvaders','jackdoku','jacktools-robby-quest'])expect((await request.get('/de/'+route+'/')).status()).toBe(200);
 if(enabled){await page.addInitScript(()=>localStorage.setItem('jacktools.calcu-fighter.settings.v1',JSON.stringify({sound:false,music:false})));await page.goto('/de/jacktools-calcu-fighter/');await page.locator('#fighter-dojo-play').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await page.locator('#fighter-pause').click();await expect(page.locator('#fighter-quick-pause')).toBeVisible();}
});
test('publication controls copied CalcuFighter assets without affecting other games',async({request})=>{
 for(const path of ['/images/calcu-fighter/preview.webp','/images/calcu-fighter/mark.svg','/audio/calcu-fighter/dojo.mp3'])expect((await request.get(path)).status(),path).toBe(enabled?200:404);
 expect((await request.get('/images/jackdoku-preview.png')).status()).toBe(200);
});
