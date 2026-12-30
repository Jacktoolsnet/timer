import {test,expect} from '@playwright/test';
import copy from '../src/lib/jackdoku-company.json' with {type:'json'};
import {readFileSync} from 'node:fs';
import {gameIds} from '../src/lib/game-catalogue';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
for(const lang of ['de','en','es','fr'] as const)test(lang+': JackDoku catalogue, current features, localized navigation and SEO',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const c=copy[lang],base=`https://games.jacktools.net/${lang}/`,path=`/${lang}/games/jackdoku/`;
 await page.goto('/'+lang+'/#games');
 const card=page.locator('[data-game-card=jackdoku]');await expect(card).toBeVisible();await expect(card.locator('h3')).toHaveText('JackDoku');
 await expect(page.locator('#games [data-game-card]')).toHaveCount(gameIds.length);
 await expect(card.locator('.games-primary')).toHaveAttribute('href',base+'jackdoku/');await expect(card.locator('.games-secondary')).toHaveAttribute('href',path);
 await expect(card.locator('img')).toHaveAttribute('src','/images/games/jackdoku-preview.png');
 const homeSchemas=await page.locator('script[type="application/ld+json"]').allTextContents();
 const list=homeSchemas.flatMap(raw=>JSON.parse(raw)['@graph']??[]).find(entity=>entity['@id']===`https://jacktools.net/${lang}/#games`);
 expect(list.itemListElement).toHaveLength(gameIds.length);expect(list.itemListElement).toContainEqual(expect.objectContaining({name:'JackDoku',url:'https://jacktools.net'+path}));
 await card.locator('.games-secondary').click();await expect(page).toHaveURL(new RegExp(path+'$'));
 await expect(page.locator('h1')).toHaveText('JackDoku');await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.summary);
 await expect(page.locator('.company-game-intro')).toContainText(c.intro);await expect(page.locator('.company-doku-detail')).toContainText(c.controls);
 for(const section of c.sections){const target=page.locator('.doku-detail-content #'+section.id);await expect(target.locator('h2')).toHaveText(section.title);for(const paragraph of section.paragraphs)await expect(target).toContainText(paragraph);}
 await expect(page.locator('.detail-game-art img')).toHaveAttribute('alt',c.caption);await expect(page.locator('figcaption')).toHaveText(c.caption);
 expect(await page.locator('.detail-game-art img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===1200&&img.naturalHeight===750)).toBe(true);
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://jacktools.net'+path);
 await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net/images/games/jackdoku-preview.png');
 await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content',c.caption);
 await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content','https://jacktools.net/images/games/jackdoku-preview.png');
 const schema=JSON.parse((await page.locator('script[type="application/ld+json"]').allTextContents()).find(raw=>JSON.parse(raw)['@type']==='VideoGame')!);
 expect(schema).toMatchObject({'@type':'VideoGame',name:'JackDoku',url:base+'jackdoku/',inLanguage:lang,isAccessibleForFree:true,genre:'Sudoku puzzle'});
 const links=[[c.info,'jackdoku-info/'],[c.guide,'jackdoku-usage/'],[c.privacy,'jackdoku-privacy/'],[c.terms,'jackdoku-terms/'],[c.catalogue,'']];
 for(const [label,route] of links)await expect(page.locator('.doku-detail-links').getByRole('link',{name:label,exact:true})).toHaveAttribute('href',base+route);
 for(const route of ['jackdoku','jackdoku-info','jackdoku-usage','jackdoku-privacy','jackdoku-terms'])expect(readFileSync(new URL(`../../games/src/pages/[lang]/${route}.astro`,import.meta.url),'utf8').length).toBeGreaterThan(0);
 await expect(page.locator('.games-hero .games-primary')).toHaveAttribute('href',base+'jackdoku/');
 await page.locator('#palette-dropdown > summary').click();
 for(const target of ['de','en','es','fr']){
  await expect(page.locator(`.language-menu a[lang=${target}]`)).toHaveAttribute('href',new RegExp(`/${target}/games/jackdoku/$`));
  await expect(page.locator(`link[rel=alternate][hreflang=${target}]`)).toHaveAttribute('href',`https://jacktools.net/${target}/games/jackdoku/`);
 }
 await page.locator('#preferences-close').click();
 await expect(page.locator('.header-nav a[href$="#games"]')).toHaveAttribute('aria-current','page');
 const xml=await (await page.request.get('/sitemap.xml')).text();for(const target of ['de','en','es','fr'])expect(xml).toContain(`https://jacktools.net/${target}/games/jackdoku/`);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 // Company promotes the game; it must never bootstrap the actual game or audio.
 await expect(page.locator('#jackdoku-shell,canvas.doku-canvas')).toHaveCount(0);
 expect(errors).toEqual([]);
 if(lang==='de')await page.screenshot({path:info.outputPath('company-jackdoku.png'),fullPage:true});
 await page.locator('.company-games-back a').click();await expect(page).toHaveURL(new RegExp('/'+lang+'/#games$'));await expect(card).toBeVisible();
});

test('JackDoku detail follows light/dark palettes and fits large fonts at 320px',async({page})=>{
 for(const width of [320,820,1440]){
  await page.setViewportSize({width,height:900});await page.goto('/de/games/jackdoku/');
  for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,theme)=>{el.setAttribute('data-theme',theme);el.setAttribute('data-palette','violet');el.setAttribute('data-font-size','3');},theme);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   const image=(await page.locator('.detail-game-art img').boundingBox())!;expect(image.width/image.height).toBeCloseTo(1200/750,1);
   for(const link of await page.locator('.company-game-actions a').all()){const box=(await link.boundingBox())!;expect(box.width).toBeLessThanOrEqual(width);expect(box.x).toBeGreaterThanOrEqual(0);}
  }
 }
 expect(readFileSync(new URL('../public/images/games/jackdoku-preview.png',import.meta.url)).equals(readFileSync(new URL('../../games/public/images/jackdoku-preview.png',import.meta.url)))).toBe(true);
});

test('JackDoku is discoverable and its detail is complete without JavaScript',async({browser,baseURL},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL,viewport:info.project.use.viewport}),page=await context.newPage();
 try{
  await page.goto('/de/');await page.locator('[data-game-card=jackdoku] .games-secondary').click();await expect(page.locator('h1')).toHaveText('JackDoku');
  await expect(page.locator('.doku-detail-content section')).toHaveCount(copy.de.sections.length);await expect(page.locator('.games-hero .games-primary')).toHaveAttribute('href','https://games.jacktools.net/de/jackdoku/');
 }finally{await context.close();}
});
