import { expect, test, type Page } from '@playwright/test';

/**
 * Browser smoke tests against the content-mode fixture build prepared by
 * scripts/e2e-build.ts (see package.json "test:e2e"). Fixture records:
 * published — Alpha Pipeline (featured), Beta Tooling (featured),
 * Epsilon Demo; draft — Gamma Draft (must never appear).
 */

const PUBLISHED = ['Alpha Pipeline', 'Beta Tooling', 'Epsilon Demo'];
const HIDDEN = ['Gamma Draft', 'Delta Archived', 'Paper Draft'];

async function collectErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  return errors;
}

test.describe('routes and shell', () => {
  test('all navigation destinations respond with the shared shell', async ({ page }) => {
    const errors = await collectErrors(page);
    const routes = ['/', '/projects/', '/research/', '/experience/'];
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), `status for ${route}`).toBe(200);
      await expect(page.locator('header.site-header')).toBeVisible();
      await expect(page.locator('footer.site-footer')).toBeVisible();
      await expect(page.locator('main#main-content')).toBeVisible();
    }
    expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  });

  test('marks the active view with aria-current="page"', async ({ page }) => {
    await page.goto('/projects/');
    const current = page.locator('a[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveText(/Projects/);

    await page.goto('/research/');
    await expect(page.locator('a[aria-current="page"]')).toHaveText(/Research/);
  });

  test('provides a skip link as the first focusable element', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const active = await page.evaluate(() => document.activeElement?.className ?? '');
    expect(active).toContain('skip-link');
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main-content');
  });

  test('404 page keeps the shell and links home', async ({ page }) => {
    const response = await page.goto('/does-not-exist/');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.locator('a[href="/"]').first()).toBeVisible();
    await expect(page.locator('header.site-header')).toBeVisible();
  });

  test('content mode pages are indexable and carry canonicals', async ({ page }) => {
    await page.goto('/');
    const html = await page.content();
    expect(html).not.toContain('noindex');
    expect(html).toContain('<link rel="canonical" href="https://abhayhk2001.github.io/"');
  });

  test('never renders skeleton placeholders or draft/archived records', async ({ page }) => {
    for (const route of ['/', '/projects/', '/research/', '/experience/']) {
      await page.goto(route);
      const html = await page.content();
      expect(html, `skeleton banner must be absent on ${route}`).not.toContain('Skeleton preview');
      expect(html, `placeholder shapes must be absent on ${route}`).not.toContain('placeholder--');
      for (const hidden of HIDDEN) {
        expect(html, `"${hidden}" must not appear on ${route}`).not.toContain(hidden);
      }
    }
    // Overview pins only the featured records; the full listing shows all.
    await page.goto('/');
    let html = await page.content();
    expect(html).toContain('Alpha Pipeline');
    expect(html).toContain('Beta Tooling');
    await page.goto('/projects/');
    html = await page.content();
    for (const title of PUBLISHED) {
      expect(html, `"${title}" should appear in the listing`).toContain(title);
    }
  });
});

test.describe('projects filter (progressive enhancement)', () => {
  test('filters by search and category with AND, count, and reset', async ({ page }) => {
    await page.goto('/projects/');
    const cards = page.locator('.project-card');
    await expect(cards).toHaveCount(3);

    const search = page.locator('#project-search');
    const category = page.locator('#project-category');
    const count = page.locator('[data-project-count]');

    await search.fill('epsilon');
    await expect(page.locator('.project-card:visible')).toHaveCount(1);
    await expect(page.locator('.project-card:visible')).toContainText('Epsilon Demo');
    await expect(count).toHaveText('1 of 3 projects');

    await category.selectOption('software');
    await search.fill('');
    await expect(page.locator('.project-card:visible')).toHaveCount(2);

    await search.fill('epsilon');
    await expect(page.locator('.project-card:visible')).toHaveCount(1);

    await page.locator('[data-project-reset]').click();
    await expect(page.locator('.project-card:visible')).toHaveCount(3);
    await expect(count).toHaveText('3 projects');
  });

  test('shows the no-results message and hides it on reset', async ({ page }) => {
    await page.goto('/projects/');
    await page.locator('#project-search').fill('no such project exists');
    await expect(page.locator('[data-project-empty]')).toBeVisible();
    await expect(page.locator('.project-card:visible')).toHaveCount(0);
    await page.locator('[data-project-reset]').click();
    await expect(page.locator('[data-project-empty]')).toBeHidden();
  });

  test('without JavaScript, all cards stay visible and controls stay hidden', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/projects/');
    await expect(page.locator('.project-card')).toHaveCount(3);
    await expect(page.locator('[data-project-filter]')).toBeHidden();
    await expect(page.locator('[data-project-empty]')).toBeHidden();
    await context.close();
  });
});

test.describe('contribution calendar', () => {
  test('renders the calendar with inspectable dates and a text alternative', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.calendar__grid')).toBeVisible();
    // 60 snapshot days in the fixture, plus null padding cells for partial weeks.
    await expect(
      page.locator('.calendar__grid .calendar__day:not(.calendar__day--empty)'),
    ).toHaveCount(60);
    await expect(page.locator('.calendar__months')).toBeVisible();
    await expect(page.getByText(/GitHub contributions, /)).toBeVisible();

    await page.locator('#calendar-date').fill('2025-10-13');
    await expect(page.locator('[data-calendar-output]')).toHaveText(/contributions$/);

    await expect(page.locator('details.calendar__table summary')).toBeVisible();
  });
});

test.describe('responsive composition', () => {
  for (const width of [360, 390, 768, 1024, 1440]) {
    test(`no horizontal page overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `page overflow at ${width}px`).toBeLessThanOrEqual(0);
    });
  }

  test('calendar scrolls locally instead of widening the page at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    await page.goto('/');
    const pageOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(pageOverflow).toBeLessThanOrEqual(0);
    const calendar = page.locator('.calendar__scroll');
    await expect(calendar).toBeVisible();
  });
});
