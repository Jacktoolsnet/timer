import {test,expect} from '@playwright/test';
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
  await expect(link).toHaveAttribute('href',`/${lang}/games/`);await link.click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/games/$'));await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('.header-nav a[aria-current=page]')).toHaveText(label);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://jacktools.net/${lang}/games/`);
  await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(5);
  await expect(page.locator('.company-game-card h3')).toHaveText('JackTools Racer');
  await expect(page.locator('.company-game-card .games-primary')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer/`);
  await expect(page.locator('.company-games-external a')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/`);
  await page.locator('.company-game-card .games-secondary').click();
  await expect(page).toHaveURL(new RegExp('/'+lang+'/games/jacktools-racer/$'));
  await expect(page.locator('h1')).toHaveText('JackTools Racer');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href',`https://jacktools.net/${lang}/games/jacktools-racer/`);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net/images/games/jacktools-racer-concept.png');
  for(const target of Object.keys(languages))await expect(page.locator(`link[hreflang=${target}]`)).toHaveAttribute('href',`https://jacktools.net/${target}/games/jacktools-racer/`);
  const graphs=await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(JSON.parse(graphs[0])['@graph'].some((entity:any)=>entity['@type']==='VideoGame'&&entity.url===`https://games.jacktools.net/${lang}/jacktools-racer/`)).toBe(true);
  await expect(page.locator('.company-game-features').first().locator('section')).toHaveCount(4);
  await expect(page.locator('.company-games-end .games-primary')).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer/`);
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect(page.locator('.header-nav a[aria-current=page]')).toHaveText(label);
  // Language switch stays on the corresponding Company game detail page.
  await page.locator('#palette-dropdown > summary').click();
  for(const target of Object.keys(languages))await expect(page.locator(`.language-menu a[lang=${target}]`)).toHaveAttribute('href',new RegExp(`/${target}/games/jacktools-racer/$`));
  await page.locator('#preferences-close').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de'){
   await page.screenshot({path:info.outputPath('racer-detail.png'),fullPage:true});
   await page.locator('.company-games-back a').click();await expect(page).toHaveURL(/\/de\/games\/$/);
   await page.screenshot({path:info.outputPath('games-overview.png'),fullPage:true});
  }
 }
 const sitemap=await page.request.get('/sitemap.xml');const xml=await sitemap.text();
 for(const lang of Object.keys(languages))for(const path of ['games/','games/jacktools-racer/'])expect(xml).toContain('https://jacktools.net/'+lang+'/'+path);
 expect(errors).toEqual([]);
});
test('Games header and pages fit tablet, mobile and dark appearance',async({page})=>{
 for(const width of [320,820,1100]){
  await page.setViewportSize({width,height:900});await page.goto('/fr/games/jacktools-racer/');
  await page.evaluate(()=>{document.documentElement.dataset.theme='dark';document.documentElement.dataset.palette='violet';});
  await expect(page.locator('.header-nav a[href="/fr/games/"]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const nav=await page.locator('.header-nav').boundingBox(),settings=await page.locator('.header-tools').boundingBox();
  expect(nav!.x+nav!.width<=settings!.x+1||nav!.y>=settings!.y+settings!.height-1).toBe(true);
 }
});

test('small Racer logos have a contrasting badge on light and dark pages',async({page},info)=>{
 for(const route of ['/de/games/','/de/games/jacktools-racer/']){
  await page.goto(route);const logo=page.locator('.company-racer-logo');await expect(logo).toBeVisible();
  for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,theme)=>el.setAttribute('data-theme',theme),theme);
   const style=await logo.evaluate(el=>{const s=getComputedStyle(el);return {background:s.backgroundImage,padding:parseFloat(s.paddingLeft),radius:parseFloat(s.borderRadius)};});
   expect(style.background).toContain('linear-gradient');expect(style.padding).toBeGreaterThanOrEqual(4);expect(style.radius).toBeGreaterThan(0);
   await logo.screenshot({path:info.outputPath((route.includes('racer')?'detail':'catalogue')+'-logo-'+theme+'.png')});
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
