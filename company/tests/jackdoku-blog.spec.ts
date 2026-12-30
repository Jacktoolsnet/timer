import {test,expect} from '@playwright/test';
import {getBlogPath,getBlogPost} from '../src/lib/blog';
import dokuCopy from '../src/lib/jackdoku-blog.json' with { type: 'json' };
import {languages} from '../src/lib/i18n';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('JackTools JackDoku article is localized and indexed with working game links',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 for(const lang of languages){
  const post=getBlogPost(lang,'jackdoku'),copy=dokuCopy[lang];
  await page.goto(`/${lang}/#games`);
  await expect(page.locator('.blog-home .blog-post-card:visible')).toHaveAttribute('href',getBlogPath(lang,'jackdoku'));
  await page.locator('.blog-home .blog-post-card:visible').click();
  await expect(page.locator('h1')).toHaveText(post.title);
  expect(await page.locator('.article-body').innerText()).not.toMatch(/prototyp|prototipo/i);
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',post.description);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://jacktools.net'+post.path);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content','article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net'+post.image);
  await expect(page.locator('link[hreflang]')).toHaveCount(5);
  for(const other of languages)await expect(page.locator(`link[hreflang=${other}]`)).toHaveAttribute('href','https://jacktools.net'+getBlogPath(other,'jackdoku'));
  await expect(page.locator('link[hreflang=x-default]')).toHaveAttribute('href','https://jacktools.net'+getBlogPath('en','jackdoku'));
  const schema=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'].find((s:any)=>s['@type']==='BlogPosting');
  expect(schema).toMatchObject({headline:post.title,inLanguage:lang,datePublished:'2026-12-30',about:{name:'JackDoku'}});
  await expect(page.locator('.article-byline time')).toHaveAttribute('datetime','2026-12-30');
  await expect(page.locator('.article-cover img')).toHaveAttribute('alt',copy.coverCaption);
  await expect(page.locator('.article-cover img')).toHaveJSProperty('naturalWidth',1200);
  await expect(page.locator('.article-body section')).toHaveCount(6);
  for(const [id,title,...paragraphs] of copy.sections){
   await expect(page.locator('#'+id+' h2')).toHaveText(title);
   await expect(page.locator(`.article-sidebar a[href="#${id}"]`)).toBeVisible();
   for(const text of paragraphs)await expect(page.locator('#'+id)).toContainText(text);
  }
  await expect(page.locator('.jackdoku-blog-actions a')).toHaveCount(3);
  for(const [index,path] of [`https://games.jacktools.net/${lang}/jackdoku/`,`/${lang}/games/jackdoku/`,`/${lang}/#games`].entries())await expect(page.locator('.jackdoku-blog-actions a').nth(index)).toHaveAttribute('href',path);
  await page.locator('#palette-dropdown > summary').click();
  for(const other of languages)await expect(page.locator(`.language-menu a[lang=${other}]`)).toHaveAttribute('href',new RegExp(getBlogPath(other,'jackdoku')+'$'));
  await page.locator('#preferences-close').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de')await page.screenshot({path:info.outputPath('jackdoku-blog.png'),fullPage:true});
  await page.goto(getBlogPath(lang));
  await expect(page.locator(`.blog-post-card[href="${post.path}"]`)).toHaveCount(1);
  await expect(page.locator('.blog-post-card').first()).toHaveAttribute('href',getBlogPath(lang,'jackdoku'));
  await expect(page.locator(`.blog-post-card[href="${getBlogPath(lang,'racer-update')}"]`)).toHaveCount(1);
  expect(await(await page.request.get('/sitemap.xml')).text()).toContain('https://jacktools.net'+post.path);
 }
 expect(errors).toEqual([]);
});
test('article works without JavaScript, in all styles and in print',async({browser},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport}),page=await context.newPage();
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.goto(getBlogPath('de','jackdoku'));
 await expect(page.locator('.article-body section')).toHaveCount(6);
 for(const width of [1440,390,320]){
 await page.setViewportSize({width,height:900});
 for(const theme of ['light','dark'])for(const style of ['technical','soft','minimal','warm']){
  await page.locator('html').evaluate((el,{theme,style})=>Object.assign(el.dataset,{theme,style,fontSize:'3'}),{theme,style});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 }
 await page.emulateMedia({media:'print'});
 await expect(page.locator('.site-header')).toBeHidden();
 await expect(page.locator('.article-sidebar')).toBeHidden();
 await expect(page.locator('.jackdoku-blog-actions')).toBeHidden();
 await expect(page.locator('.article-cover img')).toBeVisible();
 await expect(page.locator('.article-body')).toBeVisible();
 await context.close();
});
