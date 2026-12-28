import {test,expect} from '@playwright/test';
import {getBlogPath} from '../src/lib/blog';

test.use({javaScriptEnabled:false});
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('Robby chapter 8 gameplay screenshot is current across Company games, blog and social previews',async({page})=>{
 test.setTimeout(90000);
 const image='/images/games/robby-quest-chapter8-level76.png';
 for(const lang of ['de','en','es','fr'] as const){
  for(const [route,selector,social] of [
   ['/'+lang+'/#games','[data-game-card="jacktools-robby-quest"] img',false],
   ['/'+lang+'/games/jacktools-robby-quest/','article.company-games img',true],
   [getBlogPath(lang,'robby'),'.article-cover img',true],
  ] as const){
   await page.goto(route);
   const cover=page.locator(selector);await cover.scrollIntoViewIfNeeded();
   await expect(cover).toHaveAttribute('src',image);
   await expect(cover).toHaveAttribute('alt',/76/);
   await expect(cover).not.toHaveAttribute('alt',/concept|Konzept|Entwurf|conceptual/i);
   await expect.poll(()=>cover.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===1920&&img.naturalHeight===1200)).toBe(true);
   if(social){
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://jacktools.net'+image);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content','https://jacktools.net'+image);
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content','1920');
    await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content','1200');
   }
  }
 }
});
