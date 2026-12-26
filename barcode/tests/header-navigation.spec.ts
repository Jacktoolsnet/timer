import {test,expect} from '@playwright/test';
import {getDictionary} from '../src/lib/i18n';

test.beforeEach(async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});});
test('header switches directly between localized generation search and image scanning',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  const t=getDictionary(lang);await page.goto(`/${lang}/`);
  const nav=page.getByRole('navigation',{name:t.toolsNavigation,exact:true});
  const generate=nav.getByRole('link',{name:t.generateMode,exact:true}),scan=nav.getByRole('link',{name:t.scanMode,exact:true});
  await expect(generate).toHaveAttribute('href',`/${lang}/`);await expect(scan).toHaveAttribute('href',`/${lang}/read/`);
  await expect(generate).toHaveAttribute('aria-current','page');await expect(scan).not.toHaveAttribute('aria-current');
  await scan.focus();await expect(scan).toHaveCSS('outline-style','solid');await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`/${lang}/read/`);await expect(page.locator('#reader-file')).toBeEnabled();await expect(scan).toHaveAttribute('aria-current','page');
  await generate.click();await expect(page.locator('#format-search')).toBeVisible();await expect(page.locator('#generator')).toHaveCount(0);
  for(const route of ['qrcode','wifi','epc']){
   await page.goto(`/${lang}/${route}/`);await expect(generate).toHaveAttribute('aria-current','location');await expect(scan).not.toHaveAttribute('aria-current');
  }
  await page.goto(`/${lang}/usage/`);await expect(nav.locator('[aria-current]')).toHaveCount(0);
 }
});

test('header buttons stay centered and fit all styles at 130% with settings below the sticky header',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/read/`);
  for(const style of ['technical','minimal','warm','soft']){
   await page.evaluate(style=>{document.documentElement.dataset.style=style;document.documentElement.dataset.theme='dark';document.documentElement.style.setProperty('--font-scale','1.3');},style);
   for(const width of [1440,1024,960,680,390,320]){
    await page.setViewportSize({width,height:900});
    const header=(await page.getByRole('banner').boundingBox())!;
    const navigation=(await page.locator('.tool-navigation').boundingBox())!;
    expect(Math.abs(navigation.x+navigation.width/2-header.x-header.width/2)).toBeLessThan(1);
    const brand=(await page.locator('.site-header>.brand').boundingBox())!,settings=(await page.locator('.site-header>.header-tools').boundingBox())!;
    if(width>1200){
     expect(brand.x+brand.width).toBeLessThanOrEqual(navigation.x);
     expect(navigation.x+navigation.width).toBeLessThanOrEqual(settings.x);
    }
    for(const action of await page.locator('.tool-navigation a').all()){
     await expect(action).toBeVisible();await expect(action.locator('span')).toBeVisible();await expect(action.locator('svg')).toBeVisible();
     const bounds=(await action.boundingBox())!,label=(await action.locator('span').boundingBox())!;
     expect(bounds.width).toBeGreaterThanOrEqual(44);expect(bounds.height).toBeGreaterThanOrEqual(44);
     expect(bounds.x).toBeGreaterThanOrEqual(header.x);expect(bounds.x+bounds.width).toBeLessThanOrEqual(header.x+header.width+1);
     expect(label.x).toBeGreaterThanOrEqual(bounds.x);expect(label.x+label.width).toBeLessThanOrEqual(bounds.x+bounds.width+1);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   }
  }
  await page.locator('#palette-dropdown summary').click();
  const header=(await page.getByRole('banner').boundingBox())!,menu=(await page.locator('.preferences-panel').boundingBox())!;
  expect(menu.y).toBeGreaterThanOrEqual(header.y+header.height);expect(menu.y+menu.height).toBeLessThanOrEqual(900);
  await page.locator('#preferences-close').click();
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  await expect(page.locator('.tool-navigation')).toBeVisible();expect((await page.getByRole('banner').boundingBox())!.y).toBe(0);
 }
});

test('header navigation works without JavaScript',async({browser})=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:800}});
 try{
  const page=await context.newPage();await page.goto('http://127.0.0.1:4439/de/');
  await page.locator('[data-tool-mode=scan]').click();await expect(page).toHaveURL('http://127.0.0.1:4439/de/read/');
  await expect(page.locator('[data-tool-mode=scan]')).toHaveAttribute('aria-current','page');
  await page.locator('[data-tool-mode=generate]').click();await expect(page.locator('#format-search')).toBeVisible();
 }finally{await context.close();}
});
