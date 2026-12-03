import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Never request real ads or generate ad impressions during automated tests.
  await page.route(/https?:\/\/[^/]*(googlesyndication\.com|doubleclick\.net|googleadservices\.com)\//, route => route.fulfill({
    contentType: 'application/javascript', body: '',
  }));
});

test('responsive ad sits between spotlight and tools in every language', async ({ page }) => {
  for (const [lang, label] of Object.entries({ de: 'Werbung', en: 'Advertisement', es: 'Publicidad', fr: 'Publicité' })) {
    await page.goto('/' + lang + '/');
    const banner = page.getByRole('complementary', { name: label, exact: true });
    await expect(banner).toBeVisible();
    await expect(banner.locator('ins.adsbygoogle')).toHaveAttribute('data-ad-slot', '4560273012');
    await expect(banner.locator('ins')).toHaveAttribute('data-ad-client', 'ca-pub-5182500947872057');
    await expect(banner.locator('ins')).toHaveAttribute('data-ad-format', 'horizontal');
    await expect(page.locator('script[src*="pagead/js/adsbygoogle.js"]')).toHaveCount(1);
    expect(await page.evaluate(() => {
      const ad = document.querySelector('.company-ad')!;
      const hero = document.querySelector('#company-spotlight')!;
      const tools = document.querySelector('#tools')!;
      return Boolean(hero.compareDocumentPosition(ad) & Node.DOCUMENT_POSITION_FOLLOWING)
        && Boolean(ad.compareDocumentPosition(tools) & Node.DOCUMENT_POSITION_FOLLOWING);
    })).toBe(true);
    expect(await page.evaluate(() => (window as any).adsbygoogle.length)).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('legal pages do not load the ad unit', async ({ page }) => {
  await page.goto('/datenschutz/');
  await expect(page.locator('.company-ad')).toHaveCount(0);
  await expect(page.locator('script[src*="pagead/js/adsbygoogle.js"]')).toHaveCount(0);
  await expect(page.locator('main')).toContainText('Google AdSense');
  await expect(page.locator('main')).toContainText('Auf den Startseiten, den Tool-Anleitungen und in einzelnen Blogartikeln binden wir Google AdSense für Werbung ein.');
});

test('empty ad slot collapses and filled slot restores its label', async ({page}) => {
 await page.clock.install();
 await page.goto('/de/');
 const ad = page.locator('.company-ad');
 await expect(ad.locator('p')).toBeHidden();
 await page.clock.fastForward(11000);
 await expect(ad).toHaveAttribute('data-ad-state','pending');
 await expect(ad).toBeVisible();
 await ad.locator('ins').evaluate(el => el.setAttribute('data-ad-status','filled'));
 await expect(ad).toHaveAttribute('data-ad-state','filled');
 await expect(ad.locator('p')).toBeVisible();
 await ad.locator('ins').evaluate(el => el.setAttribute('data-ad-status','unfilled'));
 await expect(ad).toHaveAttribute('data-ad-state','empty');
 expect(await ad.evaluate(el => el.getBoundingClientRect().height)).toBe(0);
});


test('pending slot is not clipped and filled slot follows creative height', async ({page}) => {
 await page.goto('/de/');
 const ad = page.locator('.company-ad');
 await expect(ad).toHaveAttribute('data-ad-state','pending');
 // Reproduce AdSense reserving a large slot before any ad is returned.
 await ad.locator('ins').evaluate(el => {
  el.style.height = '600px';
  el.style.minHeight = '600px';
 });
 const pending = await ad.evaluate(el => {
  const style = getComputedStyle(el);
  return {height:el.getBoundingClientRect().height, top:parseFloat(style.marginTop), bottom:parseFloat(style.marginBottom)};
 });
 expect(pending.height).toBeGreaterThanOrEqual(600);
 expect(await ad.evaluate(el => getComputedStyle(el).overflow)).not.toBe('hidden');
 await ad.locator('ins').evaluate(el => {
  el.style.height = '280px';
  el.style.minHeight = '0px';
  el.setAttribute('data-ad-status','filled');
 });
 await expect(ad).toHaveAttribute('data-ad-state','filled');
 expect(await ad.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(280);
 expect(await ad.evaluate(el => getComputedStyle(el).overflow)).not.toBe('hidden');
 await ad.locator('ins').evaluate(el => el.setAttribute('data-ad-status','unfilled'));
 await expect(ad).toBeHidden();
});


test('timer guide uses shared delivery states and sits after mode comparison', async ({ page }) => {
  await page.clock.install();
  await page.goto('/de/tools/timer/');
  const ad = page.locator('.company-ad');
  await expect(ad).toHaveCount(1);
  expect(await ad.evaluate(el => Boolean(document.querySelector('#modi')!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && Boolean(el.compareDocumentPosition(document.querySelector('#countdown')!) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await expect(ad.locator('p')).toBeHidden();
  await page.clock.fastForward(11000);
  await expect(ad).toHaveAttribute('data-ad-state', 'pending');
  await expect(ad).toBeVisible();
  await ad.locator('ins').evaluate(el => {
    el.style.height = '100px';
    el.setAttribute('data-ad-status', 'filled');
  });
  await expect(ad).toHaveAttribute('data-ad-state', 'filled');
  await expect(ad.locator('p')).toBeVisible();
  await ad.locator('ins').evaluate(el => el.setAttribute('data-ad-status', 'unfilled'));
  await expect(ad).toBeHidden();
  expect(await ad.evaluate(el => el.getBoundingClientRect().height)).toBe(0);
});

for (const path of ['/de/', '/de/tools/timer/', '/de/tools/calculator/', '/de/blog/nulltopic-ki-agenten/']) {
 test(path + ': no timeout, optimized content remains visible, no refresh', async ({page}) => {
  await page.clock.install();
  await page.goto(path);
  const ad=page.locator('[data-ad-placement]'),slot=ad.locator('ins');
  await slot.evaluate(el=>{el.style.height='300px';});
  await page.clock.fastForward(60000);
  await expect(ad).toHaveAttribute('data-ad-state','pending');
  expect(await ad.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(300);
  await slot.evaluate(el=>el.setAttribute('data-ad-status','unfill-optimized'));
  await expect(ad).toHaveAttribute('data-ad-state','optimized');
  await expect(ad).toBeVisible();
  await expect(ad.locator('[data-ad-label]')).toBeHidden();
  await slot.evaluate(el=>el.setAttribute('data-ad-status','unfilled'));
  await expect(ad).toBeHidden();
  await slot.evaluate(el=>el.setAttribute('data-ad-status','filled'));
  await expect(ad).toBeVisible();
  await expect(ad.locator('[data-ad-label]')).toBeVisible();
  await slot.evaluate(el=>el.removeAttribute('data-ad-status'));
  await expect(ad).toHaveAttribute('data-ad-state','pending');
  await expect(ad).toBeVisible();
  expect(await page.evaluate(()=>(window as any).adsbygoogle.length)).toBe(1);
 });
}
