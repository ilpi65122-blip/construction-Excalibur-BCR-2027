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

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`WEB-0022 a floor opens its own room, not the S6 images (${reducedMotion})`, async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion, viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    await p.goto('/en/');
    await p.locator('[data-floor][data-level="09"]').click();
    const dialog = p.locator('[data-rooms]');
    await expect(dialog).toBeVisible();
    await expect(p.locator('[data-rooms-level]')).toHaveText('Level 09');
    await expect(p.locator('.room.on')).toHaveAttribute('data-room-view', 'apartment');
    await p.locator('[data-rooms-go="15"]').click();
    await expect(p.locator('.room.on')).toHaveAttribute('data-room-view', 'penthouse');
    await expect(p.locator('[data-rooms-up]')).toBeDisabled();
    await p.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await ctx.close();
  });
}

test('WEB-0022 no two sections of the home page show the same photo', async ({ page }) => {
  await page.goto('/en/');
  const dup = await page.locator('main').evaluate((m) => {
    const seen = new Map<string, Set<string>>();
    m.querySelectorAll<HTMLImageElement>('img').forEach((im) => {
      const src = im.getAttribute('src') ?? im.dataset.src ?? '';
      const where = im.closest('section[id], dialog')?.id || 'rooms';
      seen.set(src, (seen.get(src) ?? new Set()).add(where));
    });
    return [...seen].filter(([, w]) => w.size > 1).map(([s]) => s.split('/').pop());
  });
  // The street runs on on purpose: out of the truck (S3), the time-lapse (S4), then its finished tower (S5).
  expect(dup.sort()).toEqual(['street-1.webp', 'street-5.webp']);
});

/** Titles in three languages: no word may break in the middle or run off the screen. */
for (const width of [375, 768, 1024, 1440]) {
  test(`WEB-0022 titles fit at ${width} px in en, nl and pl`, async ({ browser }) => {
    test.setTimeout(120_000);
    const ctx = await browser.newContext({ viewport: { width, height: 820 } });
    const p = await ctx.newPage();
    const bad: string[] = [];
    for (const lang of ['en', 'nl', 'pl']) {
      await p.goto(`/${lang}/`);
      const links = await p
        .locator('header a[href]')
        .evaluateAll((as) => as.map((a) => new URL((a as HTMLAnchorElement).href).pathname));
      const pages = [...new Set(links)].filter((h) => h.startsWith(`/${lang}/`));
      for (const path of pages) {
        await p.goto(path);
        await p.evaluate(() => document.fonts.ready);
        const found = await p.evaluate(() => {
          const out: string[] = [];
          for (const el of document.querySelectorAll<HTMLElement>('main h1, main h2, main h3, main .big')) {
            if (el.closest('.sr-only, dialog:not([open])')) continue;
            const sideways = el.closest('.track');
            const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while (walk.nextNode()) {
              const node = walk.currentNode as Text;
              for (const m of node.data.matchAll(/[^\s-]+/g)) {
                const r = document.createRange();
                r.setStart(node, m.index);
                r.setEnd(node, m.index + m[0].length);
                const boxes = [...r.getClientRects()].filter((b) => b.width > 1);
                if (new Set(boxes.map((b) => Math.round(b.top))).size > 1) out.push(`broken: ${m[0]}`);
                else if (!sideways && boxes.some((b) => b.right > innerWidth + 1))
                  out.push(`cut off: ${m[0]}`);
              }
            }
          }
          return out;
        });
        bad.push(...found.map((f) => `${path} ${f}`));
      }
    }
    expect(bad).toEqual([]);
    await ctx.close();
  });
}

test('WEB-0022 phone menu covers the screen, Escape closes it', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const p = await ctx.newPage();
  await p.goto('/en/');
  await p.locator('details.mobile summary').click();
  const panel = p.locator('details.mobile ul');
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(Math.round(box.width)).toBe(375);
  expect(Math.round(box.height)).toBe(667);
  for (const a of await panel.locator('a').all()) await expect(a).toBeInViewport({ ratio: 1 });
  await p.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await p.locator('details.mobile summary').click();
  await panel.getByRole('link', { name: 'About' }).click();
  await expect(p).toHaveURL(/\/en\/about\/$/);
  await ctx.close();
});

test('WEB-0022 an empty form marks the fields and goes to the first one', async ({ page }) => {
  await page.goto('/en/contact/');
  const form = page.locator('[data-lead-form]');
  await form.locator('button[type=submit]').click();
  await expect(form.locator('[name=name]')).toBeFocused();
  await expect(form.locator('[aria-invalid=true]')).toHaveCount(2);
  await form.locator('[name=name]').fill('Test');
  await expect(form.locator('[aria-invalid=true]')).toHaveCount(1);
});

test('WEB-0022 the 404 page offers the way back in three languages', async ({ page }) => {
  const res = await page.goto('/en/does-not-exist/');
  expect(res!.status()).toBe(404);
  for (const l of ['en', 'nl', 'pl'])
    await expect(page.locator(`li[lang=${l}] a[href="/${l}/"]`)).toBeVisible();
});

test('WEB-0022 nothing is wider than the screen, and the hero button is on it', async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [width, height] of [
    [320, 640],
    [375, 812],
    [667, 375],
    [812, 375],
    [768, 1024],
    [1024, 768],
    [1920, 1080],
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    const p = await ctx.newPage();
    for (const path of ['', 'projects/', 'contractors/', 'freelancers/', 'about/', 'contact/', 'privacy/']) {
      await p.goto(`/en/${path}`);
      const extra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `/en/${path} at ${width} px`).toBeLessThanOrEqual(0);
      if (!path) await expect(p.locator('#lift .pill')).toBeInViewport({ ratio: 1 });
    }
    await ctx.close();
  }
});
