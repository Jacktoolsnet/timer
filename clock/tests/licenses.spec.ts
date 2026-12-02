import {test,expect} from '@playwright/test';

for(const [lang,title] of [['de','Open Source & Lizenzen'],['en','Open source & licenses'],['fr','Open source & licences'],['es','Código abierto y licencias']])test(`license page is linked, localized, searchable and contains original notices (${lang})`,async({page})=>{
 await page.route(/googlesyndication\.com|doubleclick\.net|googleadservices\.com/,route=>route.fulfill({body:''}));
 await page.goto(`/${lang}/`);
 await page.locator(`.site-footer a[href="/${lang}/licenses/"]`).click();
 await expect(page).toHaveURL(new RegExp(`/${lang}/licenses/`));await expect(page.locator('h1')).toHaveText(title);
 await expect(page.locator('[data-oss-page]')).toHaveAttribute('lang',lang);
 if(lang==='de')await page.screenshot({path:`/tmp/jt-open-source-${test.info().project.name}.png`});
 await expect(page.locator('.oss-assets a[href="/licenses/stars.txt"]')).toHaveCount(1);
 const search=page.locator('[data-oss-search]');await search.fill('suncalc');
 const entry=page.locator('[data-oss-package]:visible');await expect(entry).toHaveCount(1);
 await entry.locator('summary').click();await expect(entry.locator('pre').first()).toContainText('Copyright');
 await expect(entry.locator('a').first()).toHaveAttribute('href',/^https:\/\/github.com\//);
 await search.fill('no-such-package-12345');await expect(page.locator('[data-oss-package]:visible')).toHaveCount(0);
 await expect(page.locator('[data-oss-empty]')).toBeVisible();await search.fill('');
 expect(await page.locator('[data-oss-package]:visible').count()).toBeGreaterThan(100);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const language of ['de','en','fr','es'])await expect(page.locator(`.oss-languages a[lang="${language}"]`)).toHaveAttribute('href',`/${language}/licenses/`);
});
