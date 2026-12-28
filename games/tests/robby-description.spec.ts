import {test,expect} from '@playwright/test';
import {robbyCopy} from '../src/lib/robby-copy';
import company from '../../company/src/lib/robby-company.json' with {type:'json'};
import blog from '../../company/src/lib/robby-blog.json' with {type:'json'};
import {getBlogPath} from '../../company/src/lib/blog';

// Cross-site checks need a separately running Company server. The ordinary
// Games-only suite must not depend on an undeclared server or a fixed port.
test.skip(!process.env.ROBBY_COPY_COMPANY_URL,'Set ROBBY_COPY_COMPANY_URL to the local Company test server.');
test.use({javaScriptEnabled:false});
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
for(const lang of ['de','en','es','fr'] as const)test(`${lang}: Games and Company describe the current batteries in every entry point`,async({page},info)=>{
 test.setTimeout(120000);const c=robbyCopy[lang],other=company[lang];
 const companyBase=process.env.ROBBY_COPY_COMPANY_URL!;
 await page.goto('/'+lang+'/');await expect(page.locator('.robby-tile .game-tile-copy')).toContainText(c.description);
 for(const suffix of ['info','usage'] as const){
  await page.goto(`/${lang}/jacktools-robby-quest-${suffix}/`);
  await expect(page.locator('article')).toContainText(c.cellDescription);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.description);
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.goto(`/${lang}/jacktools-robby-quest/`);await expect(page.locator('#robby-entry-intro')).toHaveText(c.description);
 await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.description);
 await page.goto(companyBase+`/${lang}/`);
 await expect(page.locator('[data-game-card=jacktools-robby-quest] h3')).toHaveText('JackTools Robby Quest');
 await page.goto(companyBase+`/${lang}/games/jacktools-robby-quest/`);
 await expect(page.locator('.games-hero')).toContainText(other.summary);
 await expect(page.locator('#energiezellen')).toContainText(c.cellDescription);
 await expect(page.locator('meta[name=description]')).toHaveAttribute('content',other.summary);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(lang==='de')await page.locator('#energiezellen').screenshot({path:info.outputPath('battery-description.png')});
 await page.goto(companyBase+getBlogPath(lang,'robby'));
 await expect(page.locator('.article-lead')).toHaveText(blog[lang].lead);
 await expect(page.locator('.article-body')).toContainText(c.cellDescription);
 await expect(page.locator('meta[name=description]')).toHaveAttribute('content',blog[lang].description);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
