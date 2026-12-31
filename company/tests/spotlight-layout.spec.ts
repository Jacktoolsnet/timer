import {test,expect} from '@playwright/test';

test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
});

for(const lang of ['de','en','es','fr']){
 test(`${lang}: all narrow-screen spotlights have equal-width centered stacked actions`,async({page},info)=>{
  await page.goto(`/${lang}/`);
  for(const width of [320,390,600,760]){
   await page.setViewportSize({width,height:900});
   for(const [style,fontSize] of [['technical','0'],['technical','3'],['minimal','3'],['soft','3']]){
    const layouts=await page.evaluate(({style,fontSize})=>{
     const root=document.documentElement;
     root.dataset.style=style;root.dataset.fontSize=fontSize;
     const hero=document.getElementById('company-spotlight')!;
     const original=Array.from(hero.childNodes,node=>node.cloneNode(true));
     const catalogue=hero.dataset.catalogue;
     const templates=document.querySelectorAll<HTMLTemplateElement>('template[data-spotlight],template[data-game-spotlight]');
     const layouts=[];
     for(const template of templates){
      hero.replaceChildren(template.content.cloneNode(true));
      hero.dataset.catalogue=template.dataset.gameSpotlight?'games':'tools';
      const actions=hero.querySelector<HTMLElement>('.hero-actions')!;
      const copy=hero.querySelector<HTMLElement>('.hero-copy')!.getBoundingClientRect();
      const buttons=Array.from(actions.querySelectorAll('a'),link=>{
       const box=link.getBoundingClientRect();
       return {x:box.x,y:box.y,width:box.width,height:box.height,contentFits:link.scrollWidth<=link.clientWidth};
      });
      layouts.push({id:template.dataset.spotlight??template.dataset.gameSpotlight,buttons,center:copy.x+copy.width/2,containerWidth:copy.width,overflow:root.scrollWidth>innerWidth});
     }
     hero.replaceChildren(...original);
     if(catalogue)hero.dataset.catalogue=catalogue;else delete hero.dataset.catalogue;
     return layouts;
    },{style,fontSize});
    expect(layouts.length).toBeGreaterThan(9);
    for(const layout of layouts){
     const label=`${lang}, ${width}px, ${style}, font ${fontSize}, ${layout.id}`;
     expect(layout.buttons,label).toHaveLength(2);
     const [a,b]=layout.buttons;
     expect(Math.abs(a.width-b.width),label).toBeLessThan(1);
     expect(Math.abs(a.x-b.x),label).toBeLessThan(1);
     expect(Math.abs(a.x+a.width/2-layout.center),label).toBeLessThan(1);
     expect(a.width,label).toBeCloseTo(Math.min(layout.containerWidth,360),0);
     expect(b.y,label).toBeGreaterThan(a.y+a.height);
     for(const button of [a,b]){
      expect(button.height,label).toBeGreaterThanOrEqual(50);
      expect(button.contentFits,label).toBe(true);
     }
     expect(layout.overflow,label).toBe(false);
    }
   }
  }
  if(lang==='de')await page.locator('#company-spotlight').screenshot({path:info.outputPath('spotlight-narrow.png')});
 });
}

test('wide-screen spotlight actions retain their flexible desktop layout',async({page})=>{
 for(const width of [761,820,1440]){
  await page.setViewportSize({width,height:1000});
  await page.goto('/de/');
  await expect(page.locator('#company-spotlight .hero-actions')).toHaveCSS('display','flex');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
