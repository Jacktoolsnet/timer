import {test,expect} from '@playwright/test';
import type {Route} from '@playwright/test';
import {localizedGuides} from '../src/lib/guide-copy';
import {organization} from '../src/lib/organization';
import {getBlogPath} from '../src/lib/blog';
const languages=['de','en','es','fr'] as const;
const slugs=['barcode','calculator','metronome'];
const localOnly=(route:Route)=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort();
test.beforeEach(async({page})=>{await page.route('**/*',localOnly);await page.emulateMedia({reducedMotion:'reduce'});});
for(const lang of languages){
 test(`${lang}: persistent categories, localized numbers and compact catalogue`,async({page})=>{
  await page.goto(`/${lang}/`);
  await expect(page.locator('.home-intro-copy')).toHaveCount(1);
  for(const name of ['MessageDrop','Breathe','Relax','GiroCode'])await expect(page.locator('.home-intro-copy')).toContainText(name);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('#tools .compact-tool-card')).toHaveCount(9);
  for(const card of await page.locator('#tools .compact-tool-card').all()){
   await expect(card.locator('h3')).toHaveCount(1);
   await expect(card.locator('.timer-card-actions a')).toHaveCount(2);
   await expect(card.locator('.guide-facts')).toHaveCount(0);
  }
  const number=new Intl.NumberFormat(lang,{minimumFractionDigits:2,maximumFractionDigits:2});
  await expect(page.locator('.calculator-preview b')).toHaveText([100,120,144].map(n=>number.format(n)));
  await page.evaluate(()=>{
   const template=document.querySelector<HTMLTemplateElement>('template[data-spotlight="calculator"]')!;
   document.getElementById('company-spotlight')!.replaceChildren(template.content.cloneNode(true));
  });
  await expect(page.locator('#company-spotlight .company-calculation b')).toHaveText([100,120,144].map(n=>number.format(n)));
  await expect(page.locator('#company-spotlight .company-calculation strong')).toHaveText(number.format(144));
  const percent=new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0}).format(.2);
  await expect(page.locator('#company-spotlight .company-calculation div > span').nth(1)).toHaveText('+ '+percent);
  await expect(page.locator('h1')).toHaveCount(1);
 });
 for(const slug of slugs)test(`${lang}/${slug}: clear heading, static facts and honest schema`,async({page},info)=>{
  const guide=localizedGuides(lang).find(g=>g.slug===slug)!;
  const requests:string[]=[];page.on('request',req=>requests.push(req.url()));
  await page.goto(`/${lang}/tools/${slug}/`);
  await expect(page.locator('h1')).toHaveText(guide.title);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',guide.description);
  const facts=page.locator('#kurzprofil');
  await expect(facts.locator('dt')).toHaveText(guide.facts!.map(f=>f.label));
  await expect(facts.locator('dd')).toHaveText(guide.facts!.map(f=>f.value));
  expect(await facts.evaluate(node=>Boolean(node.compareDocumentPosition(document.querySelector('.timer-showcase')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  const graph=await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.flatMap(node=>{const value=JSON.parse(node.textContent!);return value['@graph']||[value];}));
  expect(graph.find(x=>x['@type']==='Organization')).toEqual(organization);
  expect(graph.find(x=>x['@type']==='Article').headline).toBe(guide.title);
  expect(graph.some(x=>x.aggregateRating||x.review||x.dateModified||x.datePublished||x['@type']==='FAQPage')).toBe(false);
  if(slug==='barcode'){
   await expect(page.locator('#bild-api a')).toHaveAttribute('href',`https://barcode.jacktools.net/${lang}/usage/`);
   await expect(facts).toContainText({de:'Backend',en:'backend',es:'servidor',fr:'serveur'}[lang]);
  }
  if(slug==='metronome')await expect(facts).toContainText('20–300 BPM');
  await facts.screenshot({path:info.outputPath('facts.png')});
  for(const theme of ['light','dark']){
   await page.setViewportSize({width:320,height:900});
   await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;document.documentElement.style.setProperty('--font-scale','1.3');},theme);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.emulateMedia({media:'print'});
  await expect(facts).toBeVisible();
  expect(requests.some(url=>url.includes('/api/v1/barcode')||url.includes('buymeacoffee'))).toBe(false);
 });
 test(`${lang}: one Company publisher identity on homepage, guide and blog`,async({page})=>{
  for(const path of [`/${lang}/`,`/${lang}/tools/calculator/`,`/${lang}/blog/`,getBlogPath(lang,'barcode')]){
   await page.goto(path);
   const publishers=await page.locator('script[type="application/ld+json"]').evaluateAll(nodes=>nodes.flatMap(node=>{
    const value=JSON.parse(node.textContent!),graph=value['@graph']||[value];
    return graph.flatMap((entry:any)=>entry['@type']==='Organization'?[entry]:entry['@type']==='Blog'?[entry.publisher]:[]);
   }));
   expect(publishers).toHaveLength(1);expect(publishers[0]).toEqual(organization);
  }
 });
 test(`${lang}: key facts remain readable without JavaScript`,async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
  await context.route('**/*',localOnly);
  try{
   const page=await context.newPage();
   await page.goto(`${baseURL}/${lang}/`);await expect(page.locator('.home-intro-copy')).toContainText('GiroCode');
   for(const slug of slugs){
    const guide=localizedGuides(lang).find(g=>g.slug===slug)!;
    await page.goto(`${baseURL}/${lang}/tools/${slug}/`);
    await expect(page.locator('h1')).toHaveText(guide.title);
    await expect(page.locator('#kurzprofil dd')).toHaveText(guide.facts!.map(f=>f.value));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   }
  }finally{await context.close();}
 });
}
