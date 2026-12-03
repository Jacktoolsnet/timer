import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});
test('the randomly selected spotlight retains a descriptive main heading',async({page},info)=>{
 await page.goto('/de/');
 await expect(page).toHaveTitle('Online-Tools & Browser-Spiele · Jacktools.net');
 await expect(page.locator('h1')).toHaveCount(1);
 await expect(page.locator('h1')).toContainText('Tools');
 await expect(page.locator('.hero-slogan')).toBeVisible();
  await page.locator('#company-spotlight').screenshot({path:info.outputPath('home-entry.png')});
 for(const id of ['timer','clock','stopwatch','breathe','relax','message','calculator','metronome']){
  await page.evaluate(id=>{
   const template=document.querySelector<HTMLTemplateElement>(`template[data-spotlight="${id}"]`)!;
   document.getElementById('company-spotlight')!.replaceChildren(template.content.cloneNode(true));
  },id);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('Tools');
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 await page.screenshot({path:`/tmp/jacktools-company-seo-${info.project.name}.png`,fullPage:true});
});
