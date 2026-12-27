import {test,expect} from '@playwright/test';
import copy from '../src/lib/robby-company.json' with {type:'json'};
import {getBlogPath} from '../src/lib/blog';
for(const lang of ['de','en','es','fr'] as const){
 test(lang+': Company Robby Quest reflects the 100-level game and optional publication',async({page},info)=>{
  await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  const c=copy[lang],path=`/${lang}/games/jacktools-robby-quest/`,base=`https://games.jacktools.net/${lang}/`;
  await page.goto(path);
  await expect(page.locator('h1')).toHaveText('JackTools Robby Quest');
  expect(await page.locator('.company-robby-detail').innerText()).not.toMatch(/prototyp|prototipo/i);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.summary);
  await expect(page.locator('.games-hero')).toContainText('100');
  await expect(page.locator('.company-game-intro')).toContainText(c.intro);
  await expect(page.locator('figcaption')).toHaveText(c.caption);
  for(const section of c.sections){
   const target=page.locator('.robby-detail-content #'+section.id);
   await expect(target.locator('h2')).toHaveText(section.title);
   for(const text of section.paragraphs)await expect(target).toContainText(text);
  }
  await expect(page.locator('.company-robby-detail')).toContainText(c.controls);
  await expect(page.locator('.robby-detail-links a')).toHaveCount(5);
  for(const [text,href] of [[c.guide,base+'jacktools-robby-quest-usage/'],[c.blog,getBlogPath(lang,'robby')],[c.privacy,base+'jacktools-robby-quest-privacy/'],[c.terms,base+'jacktools-robby-quest-terms/'],[c.catalogue,base]]){
   await expect(page.locator('.robby-detail-links').getByRole('link',{name:text,exact:true})).toHaveAttribute('href',href);
  }
  await expect(page.locator('.games-hero .games-primary')).toHaveAttribute('href',base+'jacktools-robby-quest/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://jacktools.net'+path);
  for(const other of ['de','en','es','fr'])await expect(page.locator(`head link[hreflang=${other}]`)).toHaveAttribute('href',`https://jacktools.net/${other}/games/jacktools-robby-quest/`);
  const schema=JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(schema).toMatchObject({'@type':'VideoGame',description:c.summary,inLanguage:lang});
  if(lang==='de')await page.screenshot({path:info.outputPath('company-robby-detail.png'),fullPage:true});
  await page.setViewportSize({width:320,height:844});
  await page.locator('html').evaluate(el=>Object.assign(el.dataset,{fontSize:'3',theme:'dark'}));
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
