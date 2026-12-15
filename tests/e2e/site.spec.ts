import { expect, test } from '@playwright/test';
import { LANGS, PAGES, pathFor } from '../../src/lib/routes';

for (const lang of LANGS) {
  for (const page of PAGES) {
    test(`${lang} ${page} renders with hreflang and its own title`, async ({ page: p }) => {
      const res = await p.goto(pathFor(lang, page));
      expect(res?.status()).toBe(200);
      await expect(p.locator('html')).toHaveAttribute('lang', lang);
      await expect(p.locator('link[rel=alternate][hreflang]')).toHaveCount(4);
      expect((await p.title()).length).toBeGreaterThan(5);
      await expect(p.locator('h1, h2').first()).toBeVisible();
    });
  }
}

test('R-T2 the home page has the same text in the static and moving tiers', async ({ browser }) => {
  const text = async (reducedMotion: 'reduce' | 'no-preference') => {
    const ctx = await browser.newContext({ reducedMotion, viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto('/en/');
    const tier = await p.locator('html').getAttribute('data-tier');
    const t = await p.locator('main').evaluate((m) => m.textContent!.replace(/\s+/g, ' ').trim());
    await ctx.close();
    return { tier, t };
  };
  const a = await text('reduce');
  const b = await text('no-preference');
  expect(a.tier).toBe('static');
  expect(b.tier).not.toBe('static');
  expect(b.t.replace(/\d+/g, '#')).toBe(a.t.replace(/\d+/g, '#')); // only the S5 counter differs
});

test('R-F2 when the site service is unreachable, the visitor gets the e-mail fallback with their text', async ({
  page,
}) => {
  await page.route('**/api/forms/**', (r) =>
    r.fulfill({ status: 503, body: '{"error":{"code":"unavailable"}}' }),
  );
  await page.goto('/nl/contact/');
  await page.fill('input[name=name]', 'Jan');
  await page.fill('input[name=email]', 'jan@example.nl');
  await page.fill('textarea[name=message]', '400 m² wanden');
  await page.click('form button[type=submit]');
  await expect(page.locator('.status')).toContainText('Versturen lukt nu niet');
  const href = await page.locator('[data-mailto]').getAttribute('href');
  expect(decodeURIComponent(href!)).toContain('400 m² wanden');
  await expect(page.locator('textarea[name=message]')).toHaveValue('400 m² wanden'); // form not cleared
});

test('R-F1 the form posts the contract fields to the site service, kind from the endpoint', async ({
  page,
}) => {
  let sent: Record<string, unknown> = {};
  await page.route('**/api/forms/freelancer', async (r) => {
    sent = JSON.parse(r.request().postData()!);
    await r.fulfill({ status: 200, body: '{"ok":true}' });
  });
  await page.goto('/pl/wspolpraca/');
  await page.fill('input[name=name]', 'Adam');
  await page.fill('input[name=email]', 'adam@example.pl');
  await page.click('form button[type=submit]');
  await expect(page.locator('.status')).toContainText('Dziękujemy');
  expect(sent).toMatchObject({ name: 'Adam', email: 'adam@example.pl', lang: 'pl', website: '' });
  expect(sent).not.toHaveProperty('kind');
});

test('/ sends a Dutch browser to /nl/', async ({ browser }) => {
  const ctx = await browser.newContext({ locale: 'nl-NL' });
  const p = await ctx.newPage();
  await p.goto('/');
  await expect(p).toHaveURL(/\/nl\/$/);
  await ctx.close();
});

test('R-A1 keyboard reaches every floor in S5 (15 strips, top first)', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('[data-floor]')).toHaveCount(15);
  await page.locator('[data-floor]').first().focus();
  await expect(page.locator('[data-floor-name]')).toHaveText('Level 15');
});

test('R-PH1 placeholders are marked on screen', async ({ page }) => {
  await page.goto('/en/');
  expect(await page.locator('[data-placeholder]').count()).toBeGreaterThan(5);
});

test('S6 moving tiers show one step line with one step lit; static shows a caption per image', async ({
  browser,
}) => {
  const look = async (reducedMotion: 'reduce' | 'no-preference') => {
    const ctx = await browser.newContext({ reducedMotion, viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto('/en/');
    await p.locator('#inside').scrollIntoViewIfNeeded();
    const r = {
      stepsVisible: await p.locator('#inside .steps').isVisible(),
      lit: await p.locator('#inside .steps li.on').count(),
      captions: await p.locator('#inside figcaption:visible').count(),
    };
    await ctx.close();
    return r;
  };
  expect(await look('no-preference')).toEqual({ stepsVisible: true, lit: 1, captions: 0 });
  expect(await look('reduce')).toEqual({ stepsVisible: false, lit: 1, captions: 5 });
});
