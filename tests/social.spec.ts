import { test, expect } from '@playwright/test';

const X_URL = 'https://x.com/acjr_paris';

test.describe('official X account', () => {
  for (const path of ['/fr/', '/en/', '/ar/', '/en/contact/']) {
    test(`footer links to @acjr_paris safely on ${path}`, async ({ page }) => {
      await page.goto(path);
      const link = page.locator(`.footer-social a[href="${X_URL}"]`);
      await expect(link).toHaveCount(1);
      const rel = (await link.getAttribute('rel')) ?? '';
      expect(rel.split(' ')).toEqual(expect.arrayContaining(['me', 'noopener', 'noreferrer']));
      await expect(link).not.toHaveAttribute('target', /.*/);
      await expect(link).toHaveAccessibleName(/@acjr_paris/);
      const box = (await link.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
    });
  }

  test('metadata declares the account', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('meta[name="twitter:site"]')).toHaveAttribute('content', '@acjr_paris');
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld.sameAs).toContain(X_URL);
  });
});
