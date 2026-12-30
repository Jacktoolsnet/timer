import {test,expect} from '@playwright/test';
import {getBlogPath,getBlogPost,getBlogPosts} from '../src/lib/blog';
import {racerUpdateBlogCopy} from '../src/lib/racer-update-blog';
import {languages} from '../src/lib/i18n';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('second Racer diary remains available, fully localized, dated, indexed and connected to its original',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 for(const lang of languages){
  const post=getBlogPost(lang,'racer-update'),copy=racerUpdateBlogCopy[lang];
  expect(getBlogPosts(lang)[0].key).toBe('jackdoku');
  await page.goto('/'+lang+'/#games');await expect(page.locator('.blog-home .blog-post-card:visible')).toHaveAttribute('href',getBlogPath(lang,'jackdoku'));
  await page.goto(post.path);
  await expect(page.locator('h1')).toHaveText(post.title);await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',post.description);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://jacktools.net'+post.path);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content','article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net/images/games/jacktools-racer-concept.png');
  await expect(page.locator('.article-byline time')).toHaveAttribute('datetime','2026-12-03');
  const schema=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'].find((s:any)=>s['@type']==='BlogPosting');
  expect(schema).toMatchObject({headline:post.title,inLanguage:lang,datePublished:'2026-12-03',about:{name:'JackTools Racer'}});
  for(const other of languages)await expect(page.locator(`link[hreflang=${other}]`)).toHaveAttribute('href','https://jacktools.net'+getBlogPath(other,'racer-update'));
  await expect(page.locator('.article-body section')).toHaveCount(8);
  for(const [id,title,...paragraphs] of copy.sections){
   await expect(page.locator('#'+id+' h2')).toHaveText(title);
   await expect(page.locator('.article-sidebar a[href="#'+id+'"]')).toBeVisible();
   for(const text of paragraphs)await expect(page.locator('#'+id)).toContainText(text);
  }
  await expect(page.locator('.article-series')).toHaveAttribute('aria-label',copy.series);
  await expect(page.locator('.article-series a')).toHaveAttribute('href',getBlogPath(lang,'racer'));
  await expect(page.locator('.racer-blog-actions a').first()).toHaveAttribute('href',`https://games.jacktools.net/${lang}/jacktools-racer-modes/`);
  await expect(page.locator('.racer-history')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('#palette-dropdown > summary').click();
  for(const other of languages)await expect(page.locator(`.language-menu a[lang=${other}]`)).toHaveAttribute('href',new RegExp(getBlogPath(other,'racer-update')+'$'));
  await page.locator('#preferences-close').click();
  if(lang==='de')await page.screenshot({path:info.outputPath('racer-update.png'),fullPage:true});
  await page.locator('.article-series a').click();await expect(page).toHaveURL(getBlogPath(lang,'racer'));
  await expect(page.locator('.article-series a')).toHaveAttribute('href',post.path);
  await page.goto(getBlogPath(lang));await expect(page.locator(`.blog-post-card[href="${post.path}"]`)).toHaveAttribute('href',post.path);
  expect((await (await page.request.get('/sitemap.xml')).text())).toContain('https://jacktools.net'+post.path);
 }
 expect(errors).toEqual([]);
});

test('diary is readable without scripts, fits large text and prints without navigation',async({browser},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport}),page=await context.newPage();
 await page.goto(getBlogPath('de','racer-update'));await expect(page.locator('.article-body section')).toHaveCount(8);
 await expect(page.locator('#flicker')).toContainText('eigenen Farb- und Tiefenpuffer');
 await expect(page.locator('#testing')).toContainText('nicht abschließend bewiesen');
 for(const theme of ['light','dark'])for(const style of ['technical','soft','minimal','warm']){
  await page.locator('html').evaluate((el,{theme,style})=>Object.assign(el.dataset,{theme,style,fontSize:'3'}),{theme,style});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.emulateMedia({media:'print'});await expect(page.locator('.site-header')).toBeHidden();
 await expect(page.locator('.article-sidebar')).toBeHidden();await expect(page.locator('.article-series')).toBeHidden();
 await expect(page.locator('.racer-blog-actions')).toBeHidden();await expect(page.locator('.article-body')).toBeVisible();
 await context.close();
});
