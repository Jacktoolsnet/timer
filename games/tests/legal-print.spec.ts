import {test,expect} from '@playwright/test';
test('all portal and game documents print as clean, theme-independent A4 pages without controls',async({page},info)=>{
 test.setTimeout(180000);
 const routes=[...['de','en','es','fr'].flatMap(lang=>['privacy','terms','usage'].map(kind=>lang+'/jackinvaders-'+kind)),'de/legal','en/legal','de/privacy','en/privacy','de/terms','en/terms',...['de','en','es','fr'].map(lang=>lang+'/usage'),...['de','en'].flatMap(lang=>['privacy','terms'].map(kind=>lang+'/jacktools-racer-'+kind)),...['de','en','es','fr'].map(lang=>lang+'/jacktools-racer-usage')];
 for(const route of routes){
  await page.goto('/'+route+'/');
  await page.evaluate(()=>{
   const html=document.documentElement;html.dataset.theme='dark';html.dataset.style='technical';html.dataset.palette='violet';html.dataset.fontSize='2';html.style.setProperty('--font-scale','1.4');
  });
  // Regular page remains intact before switching to the browser print medium.
  await page.emulateMedia({media:'screen'});await expect(page.locator('.site-header')).toBeVisible();
  await page.emulateMedia({media:'print'});
  await expect(page.locator('body')).toHaveClass(/legal-document/);
  for(const selector of ['.site-header','.site-footer','.skip-link','.ambient-background','.legal-nav','.legal-back','dialog']){
   for(const el of await page.locator(selector).all())await expect(el).toBeHidden();
  }
  const styles=await page.locator('.legal-page').evaluate(el=>{
   const style=getComputedStyle(el),main=getComputedStyle(document.querySelector('main')!);
   return {color:style.color,font:style.fontFamily,size:style.fontSize,opacity:main.opacity,transform:main.transform,body:getComputedStyle(document.body).backgroundColor};
  });
  expect(styles.color).toBe('rgb(0, 0, 0)');expect(styles.body).toBe('rgb(255, 255, 255)');
  expect(styles.font).toContain('Arial');expect(parseFloat(styles.size)).toBeCloseTo(14.667,1);
  expect(styles.opacity).toBe('1');expect(styles.transform).toBe('none');
  await expect(page.locator('.legal-page h1')).toBeVisible();
  expect(await page.locator('.legal-page h2').first().evaluate(el=>getComputedStyle(el).breakAfter)).toMatch(/^avoid(?:-page)?$/);
  for(const button of await page.locator('button').all())await expect(button).toBeHidden();
  if(info.project.name==='desktop'){
   const pdf=await page.pdf({path:info.outputPath(route.replace('/','-')+'.pdf'),preferCSSPageSize:true,printBackground:false});
   const box=pdf.toString('latin1').match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)/);
   expect(box).not.toBeNull();expect(Math.abs(Number(box![1])-595.28)).toBeLessThan(2);expect(Math.abs(Number(box![2])-841.89)).toBeLessThan(2);
   expect(pdf.subarray(0,5).toString()).toBe('%PDF-');expect(pdf.byteLength).toBeGreaterThan(5000);
  }
 }
 await page.screenshot({path:info.outputPath('usage-print.png'),fullPage:true});
});
