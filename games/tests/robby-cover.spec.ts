import {test,expect} from './fixtures';

test.use({javaScriptEnabled:false});
test('Robby uses the chapter 8 gameplay screenshot in the catalogue, description and sharing metadata',async({page})=>{
 const image='/images/robby-quest-chapter8-level76.png';
 for(const lang of ['de','en','es','fr']){
  for(const route of ['', 'jacktools-robby-quest-info/']){
   await page.goto('/'+lang+'/'+route);
   const cover=page.locator(route?'.info-art img':'.robby-tile figure img');
   await cover.scrollIntoViewIfNeeded();
   await expect(cover).toHaveAttribute('src',image);
   await expect(cover).toHaveAttribute('width','1920');
   await expect(cover).toHaveAttribute('height','1200');
   await expect(cover).toHaveAttribute('alt',/76/);
   await expect(cover).not.toHaveAttribute('alt',/concept|Konzept|Entwurf|conceptual/i);
   if(!route)expect(await cover.evaluate(el=>getComputedStyle(el).objectFit)).toBe('contain');
   await expect.poll(()=>cover.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0&&Math.abs(img.naturalWidth/img.naturalHeight-1.6)<.01&&img.currentSrc.includes('/images/previews/robby-quest-chapter8-level76-'))).toBe(true);
   if(route)for(const property of ['og:image','twitter:image'])await expect(page.locator(`meta[property="${property}"],meta[name="${property}"]`)).toHaveAttribute('content','https://games.jacktools.net'+image);
  }
  await page.goto('/'+lang+'/jacktools-robby-quest/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://games.jacktools.net'+image);
  const schema=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(schema.image).toBe('https://games.jacktools.net'+image);
 }
});
