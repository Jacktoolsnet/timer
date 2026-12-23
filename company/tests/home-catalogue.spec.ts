import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
});
for(const lang of ['de','en','es','fr']){
 test(lang+': tabs, direct links, history and language switch work',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/'+lang+'/');
  const tools=page.locator('#tools-tab'),games=page.locator('#games-tab');
  await expect(page.getByRole('tablist')).toHaveCount(1);
  await expect(tools).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#tools')).toBeVisible();
  await expect(page.locator('#games')).toBeHidden();
  await games.click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/#games$'));
  await expect(games).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#tools')).toBeHidden();
  await expect(page.locator('#games')).toBeVisible();
  await expect(page.locator('#games .product-card')).toHaveCount(3);
  await expect(page.locator('#games .product-card a')).toHaveCount(6);
  await expect(page.locator('#games .games-secondary').first()).toHaveAttribute('href',`/${lang}/games/jacktools-racer/`);
  await expect(page.locator('#games .games-primary').first()).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer-modes/`);
  await page.locator('#palette-dropdown > summary').click();
  for(const other of ['de','en','es','fr'])await expect(page.locator(`.language-menu a[lang=${other}]`)).toHaveAttribute('href',new RegExp(`/${other}/#games$`));
  await page.locator('#preferences-close').click();
  await page.reload();
  await expect(games).toHaveAttribute('aria-selected','true');
  await tools.click();
  await expect(tools).toHaveAttribute('aria-selected','true');
  await page.goBack();
  await expect(games).toHaveAttribute('aria-selected','true');
  await games.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(tools).toBeFocused();
  await expect(tools).toHaveAttribute('aria-selected','true');
  await page.keyboard.press('End');
  await expect(games).toBeFocused();
  await expect(games).toHaveAttribute('aria-selected','true');
  await page.keyboard.press('Home');
  await expect(tools).toBeFocused();
  await expect(tools).toHaveAttribute('aria-selected','true');
  await page.locator(`.header-nav a[href="/${lang}/#games"]`).click();
  await expect(games).toHaveAttribute('aria-selected','true');
  await expect(page.locator('#company-spotlight')).toBeInViewport();
  if(lang==='de')await page.locator('[data-home-catalogue]').screenshot({path:info.outputPath('games-tab.png')});
  for(const width of [320,820,1440]){
   await page.setViewportSize({width,height:900});
   await page.evaluate(()=>{document.documentElement.dataset.fontSize='3';document.documentElement.dataset.theme='dark';});
   await expect(page.locator('#games .games-primary').first()).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
 });
 test(lang+': former Games catalogue redirects to the home Games tab',async({page})=>{
  await page.goto('/'+lang+'/games/?from=old-link');
  await expect(page).toHaveURL(new RegExp('/'+lang+'/\\?from=old-link#games$'));
  await expect(page.locator('#games-tab')).toHaveAttribute('aria-selected','true');
 });
}

test('server-rendered catalogues stay usable without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false});
 const page=await context.newPage();
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.goto(baseURL+'/de/#games');
 await expect(page.locator('#tools')).toBeVisible();
 await expect(page.locator('#games')).toBeVisible();
 await expect(page.locator('#games .games-secondary').first()).toHaveAttribute('href','/de/games/jacktools-racer/');
 await page.goto(baseURL+'/de/games/');
 await expect(page).toHaveURL(/\/de\/#games$/);
 await expect(page.locator('#games')).toBeVisible();
 await context.close();
});

test('deployment redirects and sitemap retire only the old catalogue',()=>{
 const apache=readFileSync(new URL('../dist/.htaccess',import.meta.url),'utf8');
 const nginx=readFileSync(new URL('../hosting/tool-redirects.nginx.conf',import.meta.url),'utf8');
 const sitemap=readFileSync(new URL('../dist/sitemap.xml',import.meta.url),'utf8');
 for(const lang of ['de','en','es','fr']){
  expect(apache).toContain(`RewriteRule ^${lang}/games/?$ /${lang}/#games [R=301,L,NE]`);
  expect(nginx).toContain(`location = /${lang}/games/ { return 301 "/${lang}/$is_args$args#games"; }`);
  expect(sitemap).not.toContain(`https://jacktools.net/${lang}/games/</loc>`);
  expect(sitemap).not.toContain('#games');
  expect(sitemap).toContain(`https://jacktools.net/${lang}/games/jacktools-racer/`);
 }
});


test('catalogue buttons are stacked and equally wide on every card',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/');
  for(const width of [320,820,1440]){
   await page.setViewportSize({width,height:900});
   await page.evaluate(()=>{document.documentElement.dataset.fontSize='3';});
   for(const panel of ['tools','games']){
    await page.locator('#'+panel+'-tab').click();
    const cards=page.locator('#'+panel+' .compact-tool-card');
    for(const card of await cards.all()){
     const buttons=card.locator('.timer-card-actions a');
     await expect(buttons).toHaveCount(2);
     const first=(await buttons.nth(0).boundingBox())!,second=(await buttons.nth(1).boundingBox())!;
     expect(Math.abs(first.width-second.width)).toBeLessThan(1);
     expect(Math.abs(first.x-second.x)).toBeLessThan(1);
     expect(second.y).toBeGreaterThan(first.y+first.height);
    }
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});
