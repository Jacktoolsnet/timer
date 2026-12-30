import {gameIds} from '../src/lib/game-catalogue';
import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
});
for(const lang of ['de','en','es','fr']){
 test(lang+': only header links switch catalogues, spotlight and history',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/'+lang+'/');
  const tools=page.locator('.header-nav a[href$="#tools"]'),games=page.locator('.header-nav a[href$="#games"]');
  await expect(page.locator('.catalogue-tabs,[data-catalogue-tab],[role=tab],[role=tablist]')).toHaveCount(0);
  await expect(tools).toBeVisible();await expect(games).toBeVisible();
  await expect(page.locator('#tools')).toBeVisible();await expect(page.locator('#games')).toBeHidden();
  await games.click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/#games$'));
  await expect(games).toHaveAttribute('aria-current','location');
  await expect(page.locator('#tools')).toBeHidden();await expect(page.locator('#games')).toBeVisible();
  await expect(page.locator('#company-spotlight')).toHaveAttribute('data-catalogue','games');
  await expect(page.locator('#company-spotlight')).toBeInViewport();
  await expect(page.locator('#games .product-card')).toHaveCount(gameIds.length);
  await expect(page.locator('#games .product-card a')).toHaveCount(gameIds.length*2);
  await page.locator('#palette-dropdown > summary').click();
  for(const other of ['de','en','es','fr'])await expect(page.locator(`.language-menu a[lang=${other}]`)).toHaveAttribute('href',new RegExp(`/${other}/#games$`));
  await page.locator('#preferences-close').click();
  await page.reload();await expect(page.locator('#company-spotlight')).toHaveAttribute('data-catalogue','games');
  await tools.focus();await page.keyboard.press('Enter');
  await expect(tools).toHaveAttribute('aria-current','location');
  await expect(page.locator('#games')).toBeHidden();await expect(page.locator('#tools')).toBeVisible();
  await page.goBack();await expect(page.locator('#company-spotlight')).toHaveAttribute('data-catalogue','games');
  await page.goForward();await expect(page.locator('#company-spotlight')).toHaveAttribute('data-catalogue','tools');
  expect(errors).toEqual([]);
 });
 test(lang+': legacy Games catalogue reaches the header-controlled Games view',async({page})=>{
  await page.goto('/'+lang+'/games/?from=old-link');
  await expect(page).toHaveURL(new RegExp('/'+lang+'/\\?from=old-link#games$'));
  await expect(page.locator('.header-nav a[href$="#games"]')).toHaveAttribute('aria-current','location');
  await expect(page.locator('#games')).toBeVisible();
 });
}

test.describe('without JavaScript',()=>{
 test.use({javaScriptEnabled:false});
 test('both catalogues remain reachable through ordinary header anchors',async({page})=>{
  await page.goto('/de/');
  await expect(page.locator('#tools')).toBeVisible();await expect(page.locator('#games')).toBeVisible();
  await expect(page.locator('#games .product-card')).toHaveCount(gameIds.length);
  await expect(page.locator('.catalogue-tabs')).toHaveCount(0);
  await page.locator('.header-nav a[href$="#games"]').click();
  await expect(page).toHaveURL(/#games$/);
 });
});

test('cards retain stacked equal-width buttons without catalogue switch buttons',async({page})=>{
 for(const width of [320,820,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/de/');
  await page.evaluate(()=>{document.documentElement.dataset.fontSize='3';});
  for(const panel of ['tools','games']){
   await page.locator(`.header-nav a[href$="#${panel}"]`).click();
   for(const card of await page.locator('#'+panel+' .compact-tool-card').all()){
    const buttons=card.locator('.timer-card-actions a');await expect(buttons).toHaveCount(2);
    const a=(await buttons.nth(0).boundingBox())!,b=(await buttons.nth(1).boundingBox())!;
    expect(Math.abs(a.width-b.width)).toBeLessThan(1);expect(Math.abs(a.x-b.x)).toBeLessThan(1);expect(b.y).toBeGreaterThan(a.y+a.height);
   }
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
