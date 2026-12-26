import { test, expect } from '@playwright/test';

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
  test(path + ': no advertising scripts or manual units', async ({ page }) => {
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

test('retired advertising files are absent',async({request})=>{
 for(const path of ['/ads.txt','/adsense-diagnostic.html'])expect((await request.get(path)).status()).toBe(404);
});
