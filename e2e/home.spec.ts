import { expect, test } from '@playwright/test';

test('loads the static blog shell', async ({ page }) => {
  const pageErrors: Error[] = [];
  page.on('pageerror', error => pageErrors.push(error));

  await page.goto('/');

  await expect(page.getByRole('heading', { name: /canonical compounds blog/i })).toBeVisible();
  expect(pageErrors).toHaveLength(0);
});
