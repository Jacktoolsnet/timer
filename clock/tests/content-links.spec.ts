import {test,expect} from '@playwright/test';

test('text links share color, underline, hover and focus while buttons and branding stay unchanged',async({page})=>{
 await page.goto('/de/');
 await page.locator('[name=background]').evaluate(el=>{(el as HTMLSelectElement).value='seasonal';el.dispatchEvent(new Event('change',{bubbles:true}));});
 const credit=page.locator('.seasonal-star-hint a'),footer=page.locator('.site-footer nav a').first();
 for(const link of [credit,footer]){
  await expect(link).toHaveCSS('text-decoration-line','underline');await expect(link).toHaveCSS('font-weight','650');
  await expect(link).toHaveCSS('text-decoration-thickness','1px');
  for(const palette of ['green','blue','violet'])for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,{palette,theme})=>{el.dataset.palette=palette;el.dataset.theme=theme;},{palette,theme});
   await expect.poll(()=>link.evaluate(el=>{const probe=document.createElement('span');probe.style.color='var(--accent)';el.append(probe);const equal=getComputedStyle(el).color===getComputedStyle(probe).color;probe.remove();return equal;})).toBe(true);
  }
  if(test.info().project.name==='desktop'){await link.hover();await expect(link).toHaveCSS('text-decoration-thickness','2px');}
 }
 await expect(page.locator('.brand').first()).toHaveCSS('text-decoration-line','none');
 await page.goto('/de/legal/');
 const mail=page.locator('.legal-page a[href^="mailto:"]');
 await expect(mail).toHaveCSS('text-decoration-line','underline');await expect(mail).toHaveCSS('font-weight','650');
 await page.keyboard.press('Tab');await mail.focus();await expect(mail).toHaveCSS('outline-width','2px');
 // Links styled as buttons and language-navigation pills deliberately keep their own appearance.
 await page.locator('main').evaluate(el=>{
  const p=document.createElement('p');p.innerHTML='<a href="#main" class="primary" id="link-button-fixture">Action</a>';el.append(p);
 });
 await expect(page.locator('#link-button-fixture')).toHaveCSS('text-decoration-line','none');
});
