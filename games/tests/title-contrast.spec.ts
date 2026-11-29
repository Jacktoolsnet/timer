import {test,expect} from '@playwright/test';
test('embedded game title stays readable across all palettes, styles and light/dark themes',async({page},testInfo)=>{
 // This is a DOM/CSS test; avoid starting an unrelated 3D renderer.
 await page.route('**/src/scripts/racer.ts',route=>route.abort());
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/de/jacktools-racer/');
 await expect(page.locator('.race-title p')).toBeVisible();
 const results=await page.evaluate(()=>{
  const root=document.documentElement,panel=document.querySelector<HTMLElement>('.race-title')!;
  const luminance=(color:string)=>{
   const rgb=color.match(/[\d.]+/g)!.slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
   return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  };
  const results:{theme:string;palette:string;style:string;ratios:number[];opaque:boolean}[]=[];
  for(const theme of ['light','dark'])for(const palette of ['terracotta','blue','green','orange','red','violet','teal','rose'])for(const style of ['warm','minimal','technical','soft']){
   Object.assign(root.dataset,{theme,palette,style});
   const background=getComputedStyle(panel).backgroundColor,bg=luminance(background);
   const ratios=['.racer-brand','.racer-brand-maker','.racer-brand-name em','p'].map(selector=>{
    const fg=luminance(getComputedStyle(panel.querySelector(selector)!).color);
    return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
   });
   results.push({theme,palette,style,ratios,opaque:!background.startsWith('rgba')});
  }
  Object.assign(root.dataset,{theme:'light',palette:'green',style:'technical'});
  return results;
 });
 for(const result of results){
  expect(result.opaque,JSON.stringify(result)).toBe(true);
  for(const ratio of result.ratios)expect(ratio,JSON.stringify(result)).toBeGreaterThanOrEqual(4.5);
 }
 const panel=page.locator('.race-title');
 expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 await panel.screenshot({path:testInfo.outputPath('light-title.png')});
 await page.evaluate(()=>document.documentElement.dataset.theme='dark');
 await panel.screenshot({path:testInfo.outputPath('dark-title.png')});
});
