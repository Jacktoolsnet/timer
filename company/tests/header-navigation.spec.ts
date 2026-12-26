import {test,expect} from '@playwright/test';
import {getCompanyDictionary} from '../src/lib/company-ui';
import {gameCopy} from '../src/lib/games-copy';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});
test('icon buttons retain localized catalogue selection, keyboard navigation and Blog links',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  const t=getCompanyDictionary(lang);await page.goto(`/${lang}/`);
  const tools=page.locator('[data-header-section=tools]'),games=page.locator('[data-header-section=games]'),blog=page.locator('[data-header-section=blog]');
  await expect(tools).toHaveAccessibleName(t.tools);await expect(games).toHaveAccessibleName(gameCopy[lang].nav);await expect(blog).toHaveAccessibleName('Blog');
  await expect(tools).toHaveAttribute('href',`/${lang}/#tools`);await expect(games).toHaveAttribute('href',`/${lang}/#games`);await expect(blog).toHaveAttribute('href',`/${lang}/blog/`);
  for(const name of ['tools','games','blog']){
   const icon=page.locator(`[data-header-icon=${name}]`);await expect(icon).toBeVisible();await expect(icon).toHaveAttribute('aria-hidden','true');await expect(icon).toHaveAttribute('focusable','false');
  }
  await expect(tools).toHaveAttribute('aria-current','location');
  await games.locator('svg').click();await expect(page.locator('#games')).toBeVisible();await expect(games).toHaveAttribute('aria-current','location');
  await games.focus();await page.keyboard.press('Shift+Tab');await expect(tools).toBeFocused();await expect(tools).toHaveCSS('outline-style','solid');await page.keyboard.press('Enter');
  await expect(page.locator('#tools')).toBeVisible();await expect(tools).toHaveAttribute('aria-current','location');
  await blog.click();await expect(page).toHaveURL(`/${lang}/blog/`);await expect(blog).toHaveAttribute('aria-current','page');
 }
});

test('Barcode-style segments are centered and readable across languages, styles and narrow screens',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/`);await expect(page.locator('[data-header-section=tools]')).toHaveAttribute('aria-current','location');
  for(const style of ['technical','minimal','warm','soft']){
   await page.evaluate(style=>{document.documentElement.dataset.style=style;document.documentElement.dataset.theme='dark';document.documentElement.style.setProperty('--font-scale','1.3');},style);
   for(const width of [1440,1280,1024,820,390,320]){
    await page.setViewportSize({width,height:900});
    const header=(await page.locator('.site-header').boundingBox())!,nav=(await page.locator('.header-nav-links').boundingBox())!;
    expect(Math.abs(nav.x+nav.width/2-header.x-header.width/2)).toBeLessThan(1);
    for(const action of await page.locator('[data-header-section]').all()){
     await expect(action).toBeVisible();await expect(action.locator('svg')).toHaveCSS('width','20px');await expect(action).toHaveCSS('font-weight','650');
     await expect(action).toHaveCSS('border-radius',style==='technical'?'5px':style==='minimal'?'2px':style==='soft'?'15px':'9px');
     const bounds=(await action.boundingBox())!,label=(await action.locator('span').boundingBox())!;
     expect(bounds.width).toBeGreaterThanOrEqual(44);expect(bounds.height).toBeGreaterThanOrEqual(44);
     expect(label.x).toBeGreaterThanOrEqual(bounds.x);expect(label.x+label.width).toBeLessThanOrEqual(bounds.x+bounds.width+1);
     expect(bounds.x).toBeGreaterThanOrEqual(header.x);expect(bounds.x+bounds.width).toBeLessThanOrEqual(header.x+header.width+1);
    }
    await expect(page.locator('.header-nav-links')).toHaveCSS('gap','4px');await expect(page.locator('.header-nav-links')).toHaveCSS('padding','4px');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   }
  }
  await page.locator('#palette-dropdown summary').click();
  const header=(await page.locator('.site-header').boundingBox())!,menu=(await page.locator('.preferences-panel').boundingBox())!;
  expect(menu.y).toBeGreaterThanOrEqual(header.y+header.height);expect(menu.y+menu.height).toBeLessThanOrEqual(900);
  await page.locator('#preferences-close').click();
 }
});

test('tool guide header actions remain visible and do not overflow alongside the three icon buttons',async({page})=>{
 for(const lang of ['de','en','es','fr'])for(const guide of ['timer','clock']){
  await page.goto(`/${lang}/tools/${guide}/`);await page.setViewportSize({width:320,height:900});await page.evaluate(()=>document.documentElement.style.setProperty('--font-scale','1.3'));
  await expect(page.locator('[data-header-section]')).toHaveCount(3);
  await expect(page.locator('.timer-header-action,.guide-header-action')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});

test('header icon links work without JavaScript',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
 try{
  const page=await context.newPage();await page.goto(`${baseURL}/de/`);
  await page.locator('[data-header-section=games]').click();await expect(page).toHaveURL(/#games$/);await expect(page.locator('#games')).toBeVisible();
  await page.locator('[data-header-section=blog]').click();await expect(page).toHaveURL(/\/de\/blog\/$/);await expect(page.locator('[data-header-section=blog]')).toHaveAttribute('aria-current','page');
 }finally{await context.close();}
});
