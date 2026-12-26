import {test,expect} from '@playwright/test';
const labels={de:'JackTools unterstützen',en:'Support JackTools',es:'Apoyar a JackTools',fr:'Soutenir JackTools'};
for(const [lang,label] of Object.entries(labels))test(`${lang}: support links are localized, optional and contact the provider only on navigation`,async({page})=>{
 const requests:string[]=[];
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(['127.0.0.1','localhost'].includes(url.hostname))return route.continue();
  requests.push(url.href);return route.abort();
 });
 await page.goto('/'+lang+'/');
 await expect(page.locator('.site-footer .footer-brand')).toHaveCount(0);
 await expect(page.locator('.footer-support > .jacktools-support')).toHaveCount(1);
 const footer=page.locator('.site-footer .jacktools-support');
 await expect(footer.locator('span').first()).toHaveText(label);
 const personal=page.locator('#ueber-jacktools .about-support .jacktools-support');
 await expect(personal).toHaveCount(1);
 await expect(page.locator('.about-intro .about-support,.support-note')).toHaveCount(0);
 const support=page.locator('.about-details > .about-support');
 const feedback=page.locator('.about-details > .about-feedback');
 const widths=await Promise.all([support,feedback].map(el=>el.evaluate(node=>node.getBoundingClientRect().width)));
 expect(Math.abs(widths[0]-widths[1])).toBeLessThan(1);
 expect(await support.evaluate(node=>Boolean(node.nextElementSibling?.classList.contains('about-feedback')))).toBe(true);
 for(const link of [footer,personal]){
  await expect(link).toHaveAttribute('href','https://buymeacoffee.com/jacktoolsnet');
  await expect(link).toHaveAttribute('target','_blank');
  await expect(link).toHaveAttribute('rel','noopener noreferrer');
  await expect(link).toHaveAttribute('referrerpolicy','no-referrer');
  await expect(link).toHaveAttribute('data-astro-prefetch','false');
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeVisible();await link.hover();await link.focus();
 }
 expect(requests.filter(url=>url.includes('buymeacoffee'))).toEqual([]);
 await page.setViewportSize({width:320,height:800});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
