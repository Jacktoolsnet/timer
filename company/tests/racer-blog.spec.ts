import {test,expect} from '@playwright/test';
import {getBlogPost,getBlogPath} from '../src/lib/blog';
import {racerBlogCopy} from '../src/lib/racer-blog';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});
test('Racer origin story remains translated, illustrated and linked to the new development diary',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['de','en','es','fr'] as const){
  const post=getBlogPost(lang,'racer'),copy=racerBlogCopy[lang];
  await page.goto('/'+lang+'/#games');await expect(page.locator('.blog-home .blog-post-card:visible')).toHaveAttribute('href',getBlogPath(lang,'jackdoku'));
  await page.goto(post.path);await expect(page.locator('h1')).toHaveText(post.title);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',post.description);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content','article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net/images/games/jacktools-racer-concept.png');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://jacktools.net'+post.path);
  for(const other of ['de','en','es','fr'] as const)await expect(page.locator(`link[hreflang=${other}]`)).toHaveAttribute('href','https://jacktools.net'+getBlogPath(other,'racer'));
  await expect(page.locator('.article-cover img')).toHaveAttribute('alt',post.coverCaption);
  await expect(page.locator('.article-cover figcaption')).toHaveText(post.coverCaption);
  await expect(page.locator('.article-byline time')).toHaveAttribute('datetime','2026-11-30');
  const schema=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(schema['@graph'].find((item:any)=>item['@type']==='BlogPosting')).toMatchObject({datePublished:'2026-11-30',about:{name:'JackTools Racer'}});
  await expect(page.locator('.article-body section')).toHaveCount(8);
  for(const [id,title,...paragraphs] of copy.sections){
   await expect(page.locator('#'+id+' h2')).toHaveText(title);await expect(page.locator('.article-sidebar a[href="#'+id+'"]')).toBeVisible();
   for(const paragraph of paragraphs)await expect(page.locator('#'+id)).toContainText(paragraph);
  }
  await expect(page.locator('.racer-blog-actions a').nth(0)).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer-modes/`);
  await expect(page.locator('.racer-blog-actions a').nth(1)).toHaveAttribute('href',`/${lang}/games/jacktools-racer/`);
  await expect(page.locator('.racer-blog-actions a').nth(2)).toHaveAttribute('href',`/${lang}/#games`);
  await expect(page.locator('.article-series a')).toHaveAttribute('href',getBlogPath(lang,'racer-update'));
  await expect(page.locator('.racer-history a')).toHaveAttribute('href',getBlogPath(lang,'racer-update'));
  await expect(page.locator('.article-series')).not.toHaveAttribute('aria-label',/NullTopic/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de')await page.screenshot({path:info.outputPath('racer-blog.png'),fullPage:true});
  await page.goto(getBlogPath(lang));await expect(page.locator(`.blog-post-card[href="${post.path}"]`)).toHaveAttribute('href',post.path);
  await expect(page.locator('.article-series')).toHaveCount(0);
 }
 const xml=await(await page.request.get('/sitemap.xml')).text();
 for(const lang of ['de','en','es','fr'] as const)expect(xml).toContain('https://jacktools.net'+getBlogPath(lang,'racer'));
 expect(errors).toEqual([]);
});
test('article is readable without scripts and supports printing',async({browser},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport});const page=await context.newPage();
 await page.goto(getBlogPath('de','racer'));
 await expect(page.locator('h1')).toHaveText(racerBlogCopy.de.title);await expect(page.locator('.article-body section')).toHaveCount(8);
 await page.emulateMedia({media:'print'});await expect(page.locator('.site-header')).toBeHidden();
 await expect(page.locator('.article-sidebar')).toBeHidden();await expect(page.locator('.article-body')).toBeVisible();
 await context.close();
});
