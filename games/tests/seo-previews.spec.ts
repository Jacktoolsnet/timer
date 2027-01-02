import {test,expect} from '@playwright/test';
test.use({javaScriptEnabled:false});
test.beforeEach(async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});});

test('catalogue previews use small responsive WebPs, not the original PNG downloads',async({page},info)=>{
 const pngRequests:string[]=[];page.on('request',request=>{if(/\/(jacktools-racer-concept|jackinvaders-classic-preview|robby-quest-chapter8-level76|jackdoku-preview)\.png$/.test(request.url()))pngRequests.push(request.url());});
 await page.goto('/de/');const images=page.locator('.game-tile figure img');await expect(images).toHaveCount(4);
 for(const image of await images.all()){
  await image.scrollIntoViewIfNeeded();
  await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0&&img.currentSrc.endsWith('.webp'))).toBe(true);
  const imageBox=(await image.boundingBox())!,figureBox=(await image.locator('xpath=ancestor::figure').boundingBox())!;
  expect(imageBox.width).toBeGreaterThan(200);expect(Math.abs(imageBox.width-figureBox.width)).toBeLessThan(3);
  if(info.project.name==='mobile')expect(await image.evaluate((img:HTMLImageElement)=>Number(img.currentSrc.match(/-(\d+)\.webp$/)?.[1]))).toBeLessThanOrEqual(800);
 }
 expect(pngRequests).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await images.first().scrollIntoViewIfNeeded();await page.screenshot({path:info.outputPath('optimized-catalog.png'),animations:'disabled'});
});

test('all four localized game descriptions keep a full-width cover and discoverable content',async({page},info)=>{
 for(const lang of ['de','en','es','fr'])for(const route of ['jacktools-racer','jackinvaders','jacktools-robby-quest','jackdoku']){
  await page.goto('/'+lang+'/'+route+'-info/');await expect(page.locator('h1')).toHaveCount(1);
  const image=page.locator('.info-art img');await image.scrollIntoViewIfNeeded();
  await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0&&img.currentSrc.endsWith('.webp'))).toBe(true);
  const box=(await image.boundingBox())!,figure=(await page.locator('.info-art').boundingBox())!;
  expect(Math.abs(box.width-figure.width)).toBeLessThan(2);await expect(page.locator('.info-sections h2').first()).not.toBeEmpty();
  await expect(page.locator('.site-header .header-launch')).toHaveAttribute('href','/'+lang+'/'+(route==='jacktools-racer'?route+'-modes':route)+'/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(lang==='de')await page.screenshot({path:info.outputPath(route+'-info.png'),fullPage:true,animations:'disabled'});
 }
});
