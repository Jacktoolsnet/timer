import {test,expect} from '@playwright/test';
import {gameCopy} from '../src/lib/games-copy';
import {readFileSync} from 'node:fs';
import {colorSchemes} from '../src/lib/appearance';
const languages={de:'Games',en:'Games',es:'Juegos',fr:'Jeux'};
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});
test('Games navigation, local catalogue and Racer details work in four languages with localized outbound links and SEO',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [lang,label] of Object.entries(languages)){
  await page.goto('/'+lang+'/');
  const link=page.locator('.header-nav').getByRole('link',{name:label,exact:true});
  await expect(link).toHaveAttribute('href',`/${lang}/#games`);await link.click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/#games$'));await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.header-nav a[aria-current=location]')).toHaveText(label);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://jacktools.net/${lang}/`);
  await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(5);
  await expect(page.locator('[data-game-card=jacktools-racer] h3')).toHaveText('JackTools Racer');
  await expect(page.locator('[data-game-card=jacktools-racer] h3').locator('img,svg')).toHaveCount(0);
  await expect(page.locator('[data-game-card=jacktools-racer] .games-primary')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer-modes/`);
  await expect(page.locator('.games-external-note')).toContainText('games.jacktools.net');
  await page.locator('[data-game-card=jacktools-racer] .games-secondary').click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/games/jacktools-racer/$'));
  await expect(page.locator('h1')).toHaveText('JackTools Racer');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://jacktools.net/${lang}/games/jacktools-racer/`);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net/images/games/jacktools-racer-concept.png');
  for(const target of Object.keys(languages))await expect(page.locator(`link[hreflang=${target}]`)).toHaveAttribute('href',`https://jacktools.net/${target}/games/jacktools-racer/`);
  const graphs=await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(JSON.parse(graphs[0])['@graph'].some((entity:any)=>entity['@type']==='VideoGame'&&entity.url===`https://games.jacktools.net/${lang}/jacktools-racer-modes/`)).toBe(true);
  await expect(page.locator('[aria-labelledby=game-features] .company-game-features>section')).toHaveCount(6);
  const t=gameCopy[lang as keyof typeof gameCopy];
  await expect(page.locator('[data-game-mode]')).toHaveCount(2);
  await expect(page.locator('[data-game-mode=endless]')).toContainText(t.endlessText);
  await expect(page.locator('[data-game-mode=circuit]')).toContainText(t.circuitText);
  await expect(page.locator('[data-game-mode=endless] a')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer/`);
  await expect(page.locator('[data-game-mode=circuit] a')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer-circuits/`);
  await expect(page.locator('[data-game-mode=circuit]')).toContainText('JackTools Speedway');
  await expect(page.locator('.company-game-intro')).toContainText(t.overviewText);
  for(const [title,body] of t.features){
   const feature=page.locator('[aria-labelledby=game-features] section').filter({has:page.getByRole('heading',{name:title,exact:true})});
   await expect(feature).toContainText(body);
  }
  await expect(page.locator('.company-game-description')).toContainText(t.scoresText);
  await expect(page.locator('.company-game-description')).toContainText(t.prototypeText);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',t.detailDescription);
  await expect(page.locator('.detail-game-art img')).toHaveAttribute('alt',t.concept);
  await expect(page.locator('.company-games-end .games-primary')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer-modes/`);
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect(page.locator('.header-nav a[aria-current=page]')).toHaveText(label);
  // Language switch stays on the corresponding Company game detail page.
  await page.locator('#palette-dropdown > summary').click();
  for(const target of Object.keys(languages))await expect(page.locator(`.language-menu a[lang=${target}]`)).toHaveAttribute('href',new RegExp(`/${target}/games/jacktools-racer/$`));
  await page.locator('#preferences-close').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de'){
   await page.screenshot({path:info.outputPath('racer-detail.png'),fullPage:true});
   await page.locator('.company-games-back a').click();await expect(page).toHaveURL(/\/de\/#games$/);
   await page.screenshot({path:info.outputPath('games-overview.png'),fullPage:true});
  }
 }
 const sitemap=await page.request.get('/sitemap.xml');const xml=await sitemap.text();
 for(const lang of Object.keys(languages)){
  expect(xml).toContain('https://jacktools.net/'+lang+'/games/jacktools-racer/');
  expect(xml).not.toContain('https://jacktools.net/'+lang+'/games/</loc>');
 }
 expect(errors).toEqual([]);
});
test('Games header and pages fit tablet, mobile and dark appearance',async({page})=>{
 for(const width of [320,820,1100]){
  await page.setViewportSize({width,height:900});await page.goto('/fr/games/jacktools-racer/');
  await page.evaluate(()=>{document.documentElement.dataset.theme='dark';document.documentElement.dataset.palette='violet';});
  await expect(page.locator('.header-nav a[href="/fr/#games"]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const nav=await page.locator('.header-nav').boundingBox(),settings=await page.locator('.header-tools').boundingBox();
  expect(nav!.x+nav!.width<=settings!.x+1||nav!.y>=settings!.y+settings!.height-1).toBe(true);
 }
});

test('Company Racer marks match the Games SVG and follow all palettes in light and dark',async({page},info)=>{
 const raw=readFileSync(new URL('../../games/public/images/jacktools-racer-mark.svg',import.meta.url),'utf8');
 const paths=[...raw.matchAll(/\bd="([^"]*)"/g)].map(match=>match[1]);
 for(const route of ['/de/games/jacktools-racer/']){
  await page.goto(route);const logo=page.locator('.company-racer-logo'),svg=logo.locator('svg');await expect(svg).toBeVisible();
  await expect(svg).toHaveAttribute('viewBox','0 0 96 76');await expect(logo).toHaveAttribute('aria-hidden','true');
  expect(await svg.locator('path').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('d')))).toEqual(paths);
  const colours=new Set<string>();
  for(const theme of ['light','dark'])for(const palette of colorSchemes){
   await page.locator('html').evaluate((el,{theme,palette})=>{el.setAttribute('data-theme',theme);el.setAttribute('data-palette',palette);},{theme,palette});
   const style=await svg.evaluate(el=>{
    const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),path=el.querySelector('[stroke="var(--accent)"]')!;
    return {accent,stroke:getComputedStyle(path).stroke,raw:path.getAttribute('stroke'),background:getComputedStyle(el.parentElement!).backgroundImage};
   });
   expect(style.raw).toBe('var(--accent)');expect(style.stroke).not.toBe('none');expect(style.background).toBe('none');
   colours.add(style.stroke);
   const bounds=(await logo.boundingBox())!,art=(await svg.boundingBox())!;
   expect(Math.abs(bounds.width-art.width)).toBeLessThan(1);expect(Math.abs(art.width/art.height-96/76)).toBeLessThan(.02);
   if(palette==='green')await logo.screenshot({path:info.outputPath((route.includes('racer')?'detail':'catalogue')+'-logo-'+theme+'.png')});
  }
  expect(colours.size).toBeGreaterThanOrEqual(12);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});

test('current Racer modes and features remain readable without JavaScript',async({browser},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport});
 const page=await context.newPage();await page.goto('/de/games/jacktools-racer/');
 await expect(page.locator('[data-game-mode]')).toHaveCount(2);
 await expect(page.locator('.company-game-intro')).toContainText('Motorrad');
 await expect(page.locator('[aria-labelledby=game-features]')).toContainText('Zehn Landschaften');
 await expect(page.locator('[data-game-mode=circuit] a')).toHaveAttribute('href','https://games.jacktools.net/de/jacktools-racer-circuits/');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await context.close();
});
