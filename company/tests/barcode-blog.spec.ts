import {test,expect} from '@playwright/test';
import {getBlogPath,getBlogPost,getLatestBlogPost} from '../src/lib/blog';
import copy from '../src/lib/barcode-blog.json' with {type:'json'};
import {languages} from '../src/lib/i18n';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});

for(const lang of languages){
 test(`${lang}: Barcode launch post is featured, localized and indexed`,async({page,request},info)=>{
  const c=copy[lang],post=getBlogPost(lang,'barcode');
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  expect(getLatestBlogPost(lang,'tools')?.key).toBe('barcode');
  expect(getLatestBlogPost(lang,'games')?.key).toBe('jackdoku');
  await page.goto(`/${lang}/`);
  const card=page.locator('.blog-home .blog-post-card:visible');
  await expect(card).toHaveAttribute('href',post.path);
  await expect(card.locator('img')).toHaveAttribute('src',post.image);
  await card.click();
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText(c.title);
  await expect(page).toHaveTitle(c.title+' · Jacktools.net');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.description);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://jacktools.net'+post.path);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content','article');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net/social/barcode.png');
  await expect(page.locator('link[hreflang]')).toHaveCount(5);
  for(const other of languages)await expect(page.locator(`link[hreflang=${other}]`)).toHaveAttribute('href','https://jacktools.net'+getBlogPath(other,'barcode'));
  await expect(page.locator('link[hreflang=x-default]')).toHaveAttribute('href','https://jacktools.net'+getBlogPath('en','barcode'));
  await expect(page.locator('.article-byline time')).toHaveAttribute('datetime','2026-12-26');
  const graph=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)['@graph'];
  expect(graph.find((node:any)=>node['@type']==='BlogPosting')).toMatchObject({headline:c.title,inLanguage:lang,datePublished:'2026-12-26',about:{name:'JackTools Barcode'},image:'https://jacktools.net'+post.image});
  await expect(page.locator('.article-body section')).toHaveCount(7);
  for(const [id,title,...paragraphs] of c.sections){
   await expect(page.locator(`#${id} h2`)).toHaveText(title);
   for(const text of paragraphs)await expect(page.locator('#'+id)).toContainText(text);
   await expect(page.locator(`.article-sidebar a[href="#${id}"]`)).toBeVisible();
  }
  await expect(page.locator('.article-note')).toHaveText(c.apiNote);
  await expect(page.locator('.article-cover img')).toHaveAttribute('alt',c.coverCaption);
  await expect(page.locator('.article-cover img')).toHaveJSProperty('naturalWidth',1000);
  await expect(page.locator('.barcode-reader-figure img')).toHaveAttribute('alt',c.readerCaption);
  await page.locator('.barcode-reader-figure').scrollIntoViewIfNeeded();
  await expect(page.locator('.barcode-reader-figure img')).toHaveJSProperty('naturalWidth',1072);
  const svgResponse=await request.get(post.image);expect(svgResponse.ok()).toBe(true);
  const svg=await svgResponse.text();expect(svg).toContain(`<title id="title">`);expect(svg).toContain('<desc');expect(svg).toContain(`xml:lang="${lang}"`);
  expect(svg).not.toMatch(/<script|<image|href=|https?:\/\/(?!www.w3.org)/);
  const actions=page.locator('.barcode-blog-actions a');
  await expect(actions).toHaveCount(4);
  for(const [i,path] of [`https://barcode.jacktools.net/${lang}/`,`/${lang}/tools/barcode/`,`https://barcode.jacktools.net/${lang}/read/`,`https://barcode.jacktools.net/${lang}/usage/`].entries())await expect(actions.nth(i)).toHaveAttribute('href',path);
  await actions.nth(1).click();await expect(page).toHaveURL(new RegExp(`/${lang}/tools/barcode/$`));
  await page.goto(post.path);
  await page.locator('#palette-dropdown > summary').click();
  for(const other of languages)await expect(page.locator(`.language-menu a[lang=${other}]`)).toHaveAttribute('href',new RegExp(getBlogPath(other,'barcode')+'$'));
  const other=languages.find(l=>l!==lang)!;
  await page.locator(`.language-menu a[lang=${other}]`).click();await expect(page.locator('h1')).toHaveText(copy[other].title);
  await page.goto(getBlogPath(lang));
  await expect(page.locator(`.blog-post-card[href="${post.path}"]`)).toHaveCount(1);
  const indexSchema=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(indexSchema.blogPost).toContainEqual(expect.objectContaining({headline:c.title,url:'https://jacktools.net'+post.path}));
  expect(await(await request.get('/sitemap.xml')).text()).toContain(`<loc>https://jacktools.net${post.path}</loc>`);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de'){
   await page.goto(post.path);await page.screenshot({path:info.outputPath('barcode-blog.png'),fullPage:true});
  }
  expect(errors).toEqual([]);
 });
}

test('Barcode article works without JavaScript, across styles, narrow screens and print',async({browser,baseURL},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport}),page=await context.newPage();
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 for(const lang of languages){
  await page.goto(baseURL+getBlogPath(lang,'barcode'));
  await expect(page.locator('.article-body section')).toHaveCount(7);
  await expect(page.locator('.barcode-blog-actions a')).toHaveCount(4);
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:900});
   for(const style of ['technical','warm','minimal','soft'])for(const theme of ['light','dark']){
    await page.locator('html').evaluate((el,{style,theme})=>Object.assign(el.dataset,{style,theme,fontSize:'3'}),{style,theme});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang}/${width}/${style}/${theme}`).toBe(true);
   }
  }
 }
 await page.emulateMedia({media:'print'});
 await expect(page.locator('.site-header')).toBeHidden();await expect(page.locator('.article-sidebar')).toBeHidden();
 await expect(page.locator('.barcode-blog-actions')).toBeHidden();
 await expect(page.locator('.article-cover img')).toBeVisible();await expect(page.locator('.article-note')).toBeVisible();
 await context.close();
});
