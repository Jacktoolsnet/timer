import {test,expect} from '@playwright/test';
for(const path of ['/de/timer/','/en/timer/','/de/training/','/de/privacy/']){
 test(path+': no ad scaffolding or Google requests during development',async({page})=>{
  const requests:string[]=[];
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(['127.0.0.1','localhost'].includes(url.hostname))return route.continue();
   requests.push(url.hostname);return route.fulfill({contentType:'application/javascript',body:''});
  });
  await page.goto(path);
  await expect(page.locator('[data-ad-placement], ins.adsbygoogle, script[src*="adsbygoogle.js"]')).toHaveCount(0);
  expect(requests.filter(host=>/google|doubleclick/.test(host))).toEqual([]);
 });
}
