import {test,expect} from '@playwright/test';
import {gameIds} from '../src/lib/game-catalogue';
const titles={
 de:'Browser-Tools und Spiele für deinen Alltag',
 en:'Browser tools and games for everyday life',
 es:'Herramientas y juegos de navegador para tu día a día',
 fr:'Outils et jeux par navigateur pour votre quotidien',
};
const localOnly=(route:any)=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort();
test.beforeEach(async({page})=>{await page.route('**/*',localOnly);});
for(const [lang,title] of Object.entries(titles)){
 test(lang+': fixed page H1, unique spotlight H2s and one introduction',async({page},info)=>{
  const response=await page.goto('/'+lang+'/');
  const html=await response!.text();
  expect((html.match(/<h1(?:\s|>)/g)||[]).length).toBe(1);
  await expect(page.locator('h1')).toHaveText(title);
  await expect(page.locator('.home-intro-copy')).toHaveCount(1);
  expect(await page.locator('template').evaluateAll(templates=>templates.every(template=>!(template as HTMLTemplateElement).content.querySelector('h1,.home-intro-copy')))).toBe(true);
  const variants=await page.locator('template[data-spotlight],template[data-game-spotlight]').evaluateAll(templates=>templates.map(template=>{
   const t=template as HTMLTemplateElement;
   return {id:t.dataset.spotlight||t.dataset.gameSpotlight!,heading:t.content.querySelector('h2')!.textContent!,game:!!t.dataset.gameSpotlight};
  }));
  expect(variants.filter(v=>!v.game)).toHaveLength(9);
  expect(variants.filter(v=>v.game).map(v=>v.id).sort()).toEqual([...gameIds].sort());
  expect(new Set(variants.map(v=>v.heading)).size).toBe(variants.length);
  for(const variant of variants){
   await page.evaluate(({id,game})=>{
    const template=document.querySelector<HTMLTemplateElement>(`template[${game?'data-game-spotlight':'data-spotlight'}="${id}"]`)!;
    document.getElementById('company-spotlight')!.replaceChildren(template.content.cloneNode(true));
   },variant);
   await expect(page.locator('h1')).toHaveText(title);
   await expect(page.locator('#company-spotlight h2')).toHaveText(variant.heading);
   await expect(page.locator('.home-intro-copy')).toHaveCount(1);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.goto('/'+lang+'/#games');
  await expect(page.locator('#company-spotlight')).toHaveAttribute('data-catalogue','games');
  await expect(page.locator('h1')).toHaveText(title);
  await page.locator('.header-nav a[href$="#tools"]').click();
  await expect(page.locator('h1')).toHaveText(title);
  await page.locator('.home-introduction').screenshot({path:info.outputPath('home-heading.png')});
  await page.setViewportSize({width:320,height:844});
  await page.evaluate(()=>document.documentElement.dataset.fontSize='3');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
 test(lang+': meaningful headings and introduction without JavaScript',async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  await context.route('**/*',localOnly);
  try{
   const page=await context.newPage();await page.goto(baseURL+'/'+lang+'/');
   await expect(page.locator('h1')).toHaveText(title);
   await expect(page.locator('#company-spotlight h2')).toBeVisible();
   await expect(page.locator('.home-intro-copy')).toHaveCount(1);
  }finally{await context.close();}
 });
}
