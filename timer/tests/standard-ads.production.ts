import {test,expect} from '@playwright/test';
const projects=['timer','clock','stopwatch','breathe','relax','calculator','lava','metronome','sound'];
for(const [index,project] of projects.entries()){
 for(const path of ['/de/','/de/privacy/']){
  test(project+path+': production uses only the official Google tag',async({page})=>{
   const google:string[]=[];
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(['127.0.0.1','localhost'].includes(url.hostname))return route.continue();
    if(url.href.includes('adsbygoogle.js'))google.push(url.href);
    return route.fulfill({contentType:'application/javascript',body:''});
   });
   await page.goto('http://127.0.0.1:'+(4380+index)+path);
   const expected=path.includes('/privacy/')?0:1;
   await expect(page.locator('head script[src*="adsbygoogle.js"]')).toHaveCount(expected);
   await expect(page.locator('[data-ad-placement], ins.adsbygoogle')).toHaveCount(0);
   expect(google.length).toBe(expected);
   if(expected)expect(google[0]).toBe('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057');
   expect(await page.evaluate(()=> 'adsbygoogle' in window)).toBe(false);
  });
 }
}
