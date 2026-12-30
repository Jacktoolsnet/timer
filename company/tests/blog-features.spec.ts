import {test,expect} from '@playwright/test';
import {getLatestBlogPost,getBlogPath,blogTopics,getBlogPosts} from '../src/lib/blog';

test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
});
for(const lang of ['de','en','es','fr'] as const){
 test(lang+': newest relevant post follows header selection, reload and history',async({page})=>{
  const tools=getLatestBlogPost(lang,'tools')!,games=getLatestBlogPost(lang,'games')!;
  expect(tools.key).toBe('barcode');expect(games.key).toBe('jackdoku');
  expect(tools).toEqual(getBlogPosts(lang).find(post=>blogTopics[post.key]==='tools'));
  const card=page.locator('.blog-home .blog-post-card:visible');
  await page.goto('/'+lang+'/');
  await expect(card).toHaveCount(1);await expect(card).toHaveAttribute('href',tools.path);
  await expect(card.locator('h3')).toHaveText(tools.title);
  await page.locator('.header-nav a[href$="#games"]').click();
  await expect(card).toHaveCount(1);await expect(card).toHaveAttribute('href',games.path);
  await page.reload();await expect(card).toHaveAttribute('href',games.path);
  await page.locator('.header-nav a[href$="#tools"]').click();await expect(card).toHaveAttribute('href',tools.path);
  await page.goBack();await expect(card).toHaveAttribute('href',games.path);
  await card.click();await expect(page).toHaveURL(new RegExp(getBlogPath(lang,'jackdoku')+'$'));
 });
}
test.describe('no JavaScript',()=>{
 test.use({javaScriptEnabled:false});
 test('both topic-specific articles remain crawlable and readable',async({page})=>{
  await page.goto('/de/');
  await expect(page.locator('.blog-home .blog-post-card')).toHaveCount(2);
  for(const topic of ['tools','games'] as const){
   const feature=page.locator(`[data-blog-catalogue=${topic}]`);
   await expect(feature).toBeVisible();
   await expect(feature.locator('a')).toHaveAttribute('href',getLatestBlogPost('de',topic)!.path);
  }
 });
});
