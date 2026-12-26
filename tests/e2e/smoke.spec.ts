import { expect, test } from '@playwright/test';

test.describe('EthSwap public smoke flow', () => {
  test('landing page renders value proposition and browse link', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Trade what you have/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Browse Active Listings/i }),
    ).toBeVisible();
  });

  test('guest cannot access member dashboard without signing in', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByText(/Access Restricted/i)).toBeVisible();
  });
});
