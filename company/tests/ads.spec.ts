import { test, expect } from '@playwright/test';

const source = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057';
test.beforeEach(async ({ page }) => {
  // No real Google requests, impressions, or consent interactions in tests.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' || url.hostname === 'localhost'
      ? route.continue()
      : route.fulfill({ contentType: 'application/javascript', body: '' });
  });
});

for (const path of ['/de/', '/en/', '/es/', '/fr/', '/de/tools/timer/', '/de/tools/calculator/', '/de/blog/nulltopic-ki-agenten/']) {
  test(path + ': only the standard head tag, no manual ad units or custom lifecycle', async ({ page }) => {
    await page.goto(path);
    // Development never contacts Google; the built output is checked separately.
    await expect(page.locator('script[src*="pagead/js/adsbygoogle.js"]')).toHaveCount(0);
    await expect(page.locator('[data-ad-placement], ins.adsbygoogle, [data-ad-label], .company-ad')).toHaveCount(0);
    expect(await page.evaluate(() => 'adsbygoogle' in window)).toBe(false);
  });
}

for (const path of ['/datenschutz/', '/impressum/', '/de/licenses/', '/de/admin/']) {
  test(path + ': no advertising tag on legal or administrative pages', async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('script[src*="pagead/js/adsbygoogle.js"], [data-ad-placement]')).toHaveCount(0);
  });
}

test('isolated diagnostic has no author CSS or other scripts', async ({ page }) => {
  await page.goto('/adsense-diagnostic.html?fc=alwaysshow&fctype=gdpr');
  await expect(page.locator('script')).toHaveCount(1);
  await expect(page.locator('head script')).toHaveAttribute('src', source);
  await expect(page.locator('style, link[rel="stylesheet"], [style], [data-ad-placement], ins')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('AdSense-Diagnose');
});
