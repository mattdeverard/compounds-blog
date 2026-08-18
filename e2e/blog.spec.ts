import { expect, test, type Page } from '@playwright/test';

function collectPageErrors(page: Page) {
  const pageErrors: Error[] = [];
  page.on('pageerror', (error) => pageErrors.push(error));

  return pageErrors;
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
    .toBe(true);
}

function screenshotPath(projectName: string, filename: string): string {
  return `e2e/screenshots/${projectName}-${filename}`;
}

test('reader can browse the blog index and open the featured article', async ({
  isMobile,
  page,
}, testInfo) => {
  const pageErrors = collectPageErrors(page);

  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Compounds Blog' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    fullPage: true,
    path: screenshotPath(testInfo.project.name, 'blog-index-01.png'),
  });

  await page
    .getByRole('link', { name: /Graph Engineering Is Pointing at the Wrong Graph/ })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Graph Engineering Is Pointing at the Wrong Graph' }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    fullPage: true,
    path: screenshotPath(testInfo.project.name, 'blog-article-02.png'),
  });

  if (isMobile) {
    await expect(
      page.getByRole('img', {
        name: /A workflow graph routes work between agent steps/i,
      }),
    ).toBeVisible();
  } else {
    await expect(page.getByRole('navigation', { name: 'Article contents' })).toBeVisible();
    await page.getByRole('link', { name: 'The graph everyone can see' }).click();
    await expect(page).toHaveURL(/#the-graph-everyone-can-see$/);
  }

  await expectNoHorizontalOverflow(page);

  expect(
    pageErrors,
    `JS errors on page: ${pageErrors.map((error) => error.message).join(', ')}`,
  ).toHaveLength(0);
});

test('mobile layout has no horizontal overflow and supports /blog routes', async ({
  page,
}, testInfo) => {
  const pageErrors = collectPageErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto('/blog');
  await expect(page.getByRole('heading', { name: 'Compounds Blog' })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    fullPage: true,
    path: screenshotPath(testInfo.project.name, 'blog-index-03-mobile.png'),
  });

  await page.goto('/blog/why-grep-is-not-a-code-intelligence-strategy');
  await expect(
    page.getByRole('heading', { name: 'Why Grep Is Not a Code Intelligence Strategy' }),
  ).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({
    fullPage: true,
    path: screenshotPath(testInfo.project.name, 'blog-article-04-mobile.png'),
  });

  expect(
    pageErrors,
    `JS errors on page: ${pageErrors.map((error) => error.message).join(', ')}`,
  ).toHaveLength(0);
});

test('unknown routes show the not-found state', async ({ page }) => {
  const pageErrors = collectPageErrors(page);

  await page.goto('/no-such-post');
  await expect(page.getByRole('heading', { name: 'Article not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to blog' }).click();
  await expect(page.getByRole('heading', { name: 'Compounds Blog' })).toBeVisible();

  expect(
    pageErrors,
    `JS errors on page: ${pageErrors.map((error) => error.message).join(', ')}`,
  ).toHaveLength(0);
});
