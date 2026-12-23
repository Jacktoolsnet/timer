import {test,expect} from '@playwright/test';
const ids=['jacktools-racer','jackinvaders','jacktools-robby-quest'];
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
});
for(const [index,id] of ids.entries()){
 test('direct Games entry selects '+id+' before showing the tools',async({page})=>{
  await page.addInitScript(value=>{Math.random=()=>value;},(index+.1)/3);
  await page.goto('/de/#games');
  const hero=page.locator('#company-spotlight');
  await expect(hero).toHaveAttribute('data-game',id);
  await expect(hero).not.toHaveAttribute('data-tool',/.+/);
  await expect(hero).toBeInViewport();
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('#games .product-card')).toHaveCount(3);
  await expect(hero.locator('img')).toBeVisible();
  expect(await hero.locator('img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
  await page.locator('.header-nav a[href$="#tools"]').click();
  await expect(hero).toHaveAttribute('data-catalogue','tools');
  await expect(hero).not.toHaveAttribute('data-game',/.+/);
  await page.locator('.header-nav a[href$="#games"]').click();
  await expect(hero).toHaveAttribute('data-game',id);
  await page.reload();
  await expect(hero).toHaveAttribute('data-game',id);
  await expect(hero).toBeInViewport();
  await hero.screenshot({path:`/tmp/company-game-spotlight-${id}-${page.viewportSize()!.width}.png`});
  await page.setViewportSize({width:320,height:844});
  await page.evaluate(()=>document.documentElement.dataset.fontSize='3');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
for(const lang of ['de','en','es','fr']){
 for(const id of ids.slice(1)){
  test(lang+': '+id+' has a localized description and real game link',async({page})=>{
   await page.goto(`/${lang}/games/${id}/`);
   await expect(page.locator('h1')).toHaveText(id==='jackinvaders'?'JackInvaders':'JackTools Robby Quest');
   await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://jacktools.net/${lang}/games/${id}/`);
   await expect(page.locator('article img')).toBeVisible();
   await expect(page.locator('article a.games-primary').first()).toHaveAttribute('href',new RegExp(`https://games.jacktools.net/${lang}/`));
   await expect(page.locator('head meta[property="og:image"]')).toHaveAttribute('content',new RegExp(id==='jackinvaders'?'jackinvaders-classic-preview':'robby-quest-concept'));
   await page.locator('#palette-dropdown > summary').click();
   for(const other of ['de','en','es','fr'])await expect(page.locator(`.language-menu a[lang=${other}]`)).toHaveAttribute('href',new RegExp(`/${other}/games/${id}/$`));
  });
 }
}
