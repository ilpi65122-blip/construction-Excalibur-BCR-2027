import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { syncShowcases, type FeedItem } from '../../service/showcases.ts';
import { State } from '../../service/state.ts';
import { cfgFor, fakeFetch, json } from './helpers.ts';

const bytes = Buffer.from('fake-jpeg-bytes');
const sha = createHash('sha256').update(bytes).digest('hex');
const item = (over: Partial<FeedItem> = {}): FeedItem => ({
  id: '0193b6a8-000c-7000-8000-000000000001',
  updatedAt: '2027-05-30T14:20:00Z',
  title: { en: 'Office interior, Utrecht', nl: 'Kantoorinterieur, Utrecht', pl: 'Wnętrze biurowe, Utrecht' },
  summary: { en: 'Walls.', nl: 'Wanden.', pl: 'Ściany.' },
  place: 'Utrecht',
  year: 2027,
  images: [
    {
      index: 0,
      url: 'https://crm.test/api/v1/showcases/x/images/0',
      contentType: 'image/jpeg',
      width: 2400,
      height: 1600,
      sha256: sha,
    },
  ],
  ...over,
});
const feedAnswer =
  (items: FeedItem[], etag = '"v1"') =>
  (url: string) =>
    url.endsWith('/showcases')
      ? json(200, { generatedAt: 'x', items }, { ETag: etag })
      : new Response(bytes, { status: 200 });

describe('website-showcase-feed v1, website side', () => {
  it('copies a published showcase with its image, checked by sha256', async () => {
    const cfg = cfgFor();
    const state = new State();
    const rebuild = vi.fn(async () => {});
    const f = fakeFetch([feedAnswer([item()])]);
    expect(await syncShowcases(cfg, state, {}, { fetchImpl: f.impl, rebuild })).toBe(true);
    const files = readdirSync(cfg.contentDir);
    expect(files).toEqual(['office-interior-utrecht-000001.json']);
    const copy = JSON.parse(readFileSync(join(cfg.contentDir, files[0]), 'utf8'));
    expect(copy.title.pl).toBe('Wnętrze biurowe, Utrecht');
    expect(copy.imagePaths[0]).toMatch(
      /^\/showcases\/0193b6a8-000c-7000-8000-000000000001\/[0-9a-f]{16}\.jpg$/,
    );
    expect(copy.contractorName).toBeUndefined();
    expect(copy.imageSizes).toEqual([[2400, 1600]]);
    expect(rebuild).toHaveBeenCalledOnce();
    expect(state.showcases.get(item().id)!.state).toBe('live');
    const auth = (f.calls[0].init!.headers as Record<string, string>).Authorization;
    expect(auth).toBe('Bearer crm-token');
  });

  it('SF-02 keeps the contractor name only when the feed sends it', async () => {
    const cfg = cfgFor();
    await syncShowcases(
      cfg,
      new State(),
      {},
      { fetchImpl: fakeFetch([feedAnswer([item({ contractorName: 'Contractor X' })])]).impl },
    );
    const copy = JSON.parse(readFileSync(join(cfg.contentDir, readdirSync(cfg.contentDir)[0]), 'utf8'));
    expect(copy.contractorName).toBe('Contractor X');
  });

  it('SF-05 removes a withdrawn showcase in the next sync', async () => {
    const cfg = cfgFor();
    const state = new State();
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([item()])]).impl });
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([])]).impl });
    expect(readdirSync(cfg.contentDir)).toEqual([]);
    expect(existsSync(join(cfg.imagesDir, item().id))).toBe(false);
    expect(state.showcases.get(item().id)!.state).toBe('removed');
  });

  it('SF-06 sends If-None-Match and treats 304 as notModified without rebuilding', async () => {
    const cfg = cfgFor();
    const state = new State();
    const etag = { value: '"v1"' };
    const rebuild = vi.fn(async () => {});
    const f = fakeFetch([json(304, null)]);
    expect(await syncShowcases(cfg, state, etag, { fetchImpl: f.impl, rebuild })).toBe(false);
    expect((f.calls[0].init!.headers as Record<string, string>)['If-None-Match']).toBe('"v1"');
    expect(state.sync.lastSyncStatus).toBe('notModified');
    expect(rebuild).not.toHaveBeenCalled();
  });

  it('SF-07 CRM down: the last good copy stays and health is degraded', async () => {
    const cfg = cfgFor();
    const state = new State();
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([item()])]).impl });
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([new TypeError('down')]).impl });
    expect(readdirSync(cfg.contentDir)).toHaveLength(1);
    expect(state.sync.lastSyncStatus).toBe('failed');
    expect(state.health()).toBe('degraded');
  });

  it('SF-08 an image that does not match its sha256 does not go live; old copy kept', async () => {
    const cfg = cfgFor();
    const state = new State();
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([item()])]).impl });
    const changed = item({
      updatedAt: '2027-06-01T00:00:00Z',
      summary: { en: 'New.', nl: 'Nieuw.', pl: 'Nowe.' },
      images: [{ ...item().images[0], sha256: 'f'.repeat(64) }],
    });
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([changed])]).impl });
    const copy = JSON.parse(readFileSync(join(cfg.contentDir, readdirSync(cfg.contentDir)[0]), 'utf8'));
    expect(copy.summary.en).toBe('Walls.');
    expect(state.showcases.get(item().id)!.imagesOk).toBe(false);
  });

  it('waits out a 429 on an image (Retry-After) instead of dropping the showcase', async () => {
    const cfg = cfgFor();
    const state = new State();
    const waits: number[] = [];
    let imageCalls = 0;
    const f = fakeFetch([
      (url: string) => {
        if (url.endsWith('/showcases'))
          return json(200, { generatedAt: 'x', items: [item()] }, { ETag: '"v1"' });
        imageCalls += 1;
        return imageCalls === 1
          ? json(429, { error: { code: 'rateLimited' } }, { 'Retry-After': '7' })
          : new Response(bytes, { status: 200 });
      },
    ]);
    const sleep = async (ms: number) => {
      waits.push(ms);
    };
    expect(await syncShowcases(cfg, state, {}, { fetchImpl: f.impl, sleep })).toBe(true);
    expect(waits).toEqual([7000]);
    expect(state.showcases.get(item().id)!.state).toBe('live');
  });

  it('spaces image downloads by SYNC_GAP_MS to stay under the door rate limit', async () => {
    const cfg = cfgFor({ SYNC_GAP_MS: '3000' });
    const state = new State();
    const waits: number[] = [];
    const photos = ['a', 'b', 'c'].map((x) => Buffer.from(`photo-${x}`));
    const three = item({
      images: photos.map((p, index) => ({
        ...item().images[0],
        index,
        url: `https://crm.test/img/${index}`,
        sha256: createHash('sha256').update(p).digest('hex'),
      })),
    });
    const f = fakeFetch([
      (url: string) =>
        url.endsWith('/showcases')
          ? json(200, { generatedAt: 'x', items: [three] })
          : new Response(photos[Number(url.slice(-1))], { status: 200 }),
    ]);
    await syncShowcases(cfg, state, {}, { fetchImpl: f.impl, sleep: async (ms) => void waits.push(ms) });
    expect(waits).toEqual([3000, 3000]);
    expect(state.showcases.get(item().id)!.state).toBe('live');
  });

  it('removes a photo the CRM took off the showcase', async () => {
    const cfg = cfgFor();
    const state = new State();
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([item()])]).impl });
    const dir = join(cfg.imagesDir, item().id);
    const before = readdirSync(dir);
    const nb = Buffer.from('new-photo');
    const changed = item({
      updatedAt: '2027-06-01T00:00:00Z',
      images: [{ ...item().images[0], sha256: createHash('sha256').update(nb).digest('hex') }],
    });
    const f = fakeFetch([
      (url: string) =>
        url.endsWith('/showcases')
          ? json(200, { generatedAt: 'x', items: [changed] })
          : new Response(nb, { status: 200 }),
    ]);
    await syncShowcases(cfg, state, {}, { fetchImpl: f.impl });
    const after = readdirSync(dir);
    expect(after).toHaveLength(1);
    expect(after).not.toContain(before[0]);
  });

  it('a second edit in the same second (same updatedAt, new ETag) still replaces the copy', async () => {
    const cfg = cfgFor();
    const state = new State();
    const etag: { value?: string } = {};
    await syncShowcases(cfg, state, etag, { fetchImpl: fakeFetch([feedAnswer([item()], '"v1"')]).impl });
    const again = item({
      summary: { en: 'Walls and ceilings.', nl: 'Wanden en plafonds.', pl: 'Ściany i sufity.' },
    });
    const rebuild = vi.fn(async () => {});
    expect(
      await syncShowcases(cfg, state, etag, {
        fetchImpl: fakeFetch([feedAnswer([again], '"v2"')]).impl,
        rebuild,
      }),
    ).toBe(true);
    const copy = JSON.parse(readFileSync(join(cfg.contentDir, readdirSync(cfg.contentDir)[0]), 'utf8'));
    expect(copy.summary.en).toBe('Walls and ceilings.');
    expect(rebuild).toHaveBeenCalledOnce();
    expect(etag.value).toBe('"v2"');
  });

  it('an unchanged item in a changed feed is not rewritten', async () => {
    const cfg = cfgFor();
    const state = new State();
    await syncShowcases(cfg, state, {}, { fetchImpl: fakeFetch([feedAnswer([item()])]).impl });
    const rebuild = vi.fn(async () => {});
    expect(
      await syncShowcases(
        cfg,
        state,
        {},
        { fetchImpl: fakeFetch([feedAnswer([item()], '"v9"')]).impl, rebuild },
      ),
    ).toBe(false);
    expect(rebuild).not.toHaveBeenCalled();
  });
});
