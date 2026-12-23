import {test,expect} from '@playwright/test';
test('Robby confirmation fits wide short screens in every language and stays locked after withdrawal',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One responsive language matrix');test.setTimeout(180000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 for(const lang of ['de','en','es','fr']){
  await page.setViewportSize({width:1366,height:768});
  await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  const dialog=page.locator('#robby-entry');
  if(!await dialog.isVisible())await page.locator('#robby-review').click();
  for(const viewport of [{width:1366,height:768},{width:1024,height:600},{width:900,height:600}]){
   await page.setViewportSize(viewport);
   const layout=await dialog.evaluate(el=>{
    const intro=el.querySelector('.entry-intro')!.getBoundingClientRect(),checks=el.querySelector('.entry-checks')!.getBoundingClientRect(),r=el.getBoundingClientRect();
    return {height:el.clientHeight,scrollHeight:el.scrollHeight,width:el.clientWidth,scrollWidth:el.scrollWidth,overflow:el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1,sideBySide:intro.right<checks.left,within:r.top>=0&&r.bottom<=innerHeight};
   });expect(layout,lang+' '+viewport.width).toMatchObject({overflow:false,sideBySide:true,within:true});
  }
  await dialog.screenshot({path:info.outputPath(`confirmation-${lang}.png`)});
  if(await page.locator('#robby-entry-revoke').isVisible())await page.locator('#robby-entry-revoke').click();
  await expect(page.locator('#robby-entry-confirm')).toBeDisabled();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
  for(const input of await dialog.locator('input').all())await input.check();
  await page.locator('#robby-entry-confirm').click();await expect(dialog).toBeHidden();
  await page.locator('#robby-review').click();await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el=>el.scrollHeight>el.clientHeight+1)).toBe(false);
  await page.locator('#robby-entry-revoke').click();await expect(page.locator('#robby-entry-confirm')).toBeDisabled();
  await page.setViewportSize({width:390,height:844});
  expect(await dialog.evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);
  for(const input of await dialog.locator('input').all())await input.check();await page.locator('#robby-entry-confirm').click();
 }
});
