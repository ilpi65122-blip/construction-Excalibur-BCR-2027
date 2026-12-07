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
});
