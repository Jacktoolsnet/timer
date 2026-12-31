import {test,expect} from '@playwright/test';
test('Robby confirmation dialog fits large screens in every language and requires both switches',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One responsive language matrix');test.setTimeout(180000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/src/scripts/robby.ts*',r=>r.abort());
 await page.addInitScript(()=>localStorage.removeItem('jacktools.games.robby.confirmations.v1'));
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 for(const lang of ['de','en','es','fr']){
  await page.setViewportSize({width:1366,height:768});await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{const module='/src/lib/game-information.ts';const {createGameInformation}=await import(module);createGameInformation(document.querySelector<HTMLDialogElement>('#robby-entry')!).request(()=>{});});
  const dialog=page.locator('#robby-entry');await expect(dialog).toBeVisible();
  for(const viewport of [{width:1366,height:768},{width:1024,height:600},{width:900,height:600}]){
   await page.setViewportSize(viewport);
   const layout=await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return {overflow:el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1,within:r.top>=0&&r.bottom<=innerHeight};});
   expect(layout,lang+' '+viewport.width).toMatchObject({overflow:false,within:true});
  }
  await page.screenshot({path:info.outputPath(`information-${lang}.png`),animations:'disabled'});
  await expect(dialog.getByRole('switch')).toHaveCount(2);await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await dialog.evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);
  for(const input of await dialog.locator('input').all())await input.check();
  await page.locator('#robby-entry-confirm').click();await expect(dialog).toBeHidden();
 }
});
