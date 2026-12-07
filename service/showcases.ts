/** website-showcase-feed v1, website side: the local copy becomes exactly the feed (rules 1–4). */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Config } from './config.ts';
import type { State } from './state.ts';

type Tr = { en: string; nl: string; pl: string };
export interface FeedImage {
  index: number;
  url: string;
  contentType: string;
  width: number;
  height: number;
  sha256: string;
}
export interface FeedItem {
  id: string;
  updatedAt: string;
  title: Tr;
  summary: Tr;
  place: string;
  year: number;
  contractorName?: string;
  images: FeedImage[];
}
/** What the static site reads (src/lib/showcases.ts). */
export interface LocalShowcase {
  id: string;
  slug: string;
  updatedAt: string;
  title: Tr;
  summary: Tr;
  place: string;
  year: number;
  contractorName?: string;
  imagePaths: string[];
  imageHashes: string[];
  /** [width, height] per image, so the page reserves the space before the photo loads. */
  imageSizes: [number, number][];
  /** sha256 of the item's content as the feed sent it (image URLs left out). */
  sourceHash?: string;
}

/**
 * What the copy is keyed on. `updatedAt` has whole seconds only, so two edits in the same second
 * keep it; the feed's ETag moves, and so does this hash, so the second edit still lands.
 */
export const contentHash = (item: FeedItem) =>
  createHash('sha256')
    .update(
      JSON.stringify([
        item.updatedAt,
        item.title,
        item.summary,
        item.place,
        item.year,
        item.contractorName ?? null,
        item.images.map((i) => [i.index, i.contentType, i.width, i.height, i.sha256]),
      ]),
    )
    .digest('hex');

export const slugFor = (item: Pick<FeedItem, 'id' | 'title'>) =>
  `${item.title.en
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)}-${item.id.slice(-6)}`;

function readLocal(dir: string): Map<string, LocalShowcase> {
  const out = new Map<string, LocalShowcase>();
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const s = JSON.parse(readFileSync(join(dir, f), 'utf8')) as LocalShowcase;
    out.set(s.id, s);
  }
  return out;
}

export interface SyncDeps {
  fetchImpl?: typeof fetch;
  rebuild?: () => Promise<void>;
  sleep?: (ms: number) => Promise<void>;
}

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * One image download. The sync runs in the background, so it waits out 429 / 503 / network errors
 * (C6: at most 3 retries, Retry-After or 1 s, 4 s, 16 s) instead of giving up on the showcase.
 */
async function fetchImage(
  f: typeof fetch,
  url: string,
  headers: Record<string, string>,
  sleep: (ms: number) => Promise<void>,
): Promise<Buffer> {
  const backoff = [1000, 4000, 16000];
  for (let attempt = 0; ; attempt++) {
    let r: Response | undefined;
    try {
      r = await f(url, { headers, signal: AbortSignal.timeout(30_000) });
    } catch {
      r = undefined;
    }
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
    const retryable = !r || r.status === 429 || r.status === 503;
    if (!retryable || attempt >= 3) throw new Error(`image ${r?.status ?? 'network'}`);
    const after = Number(r?.headers.get('retry-after') ?? 0) * 1000;
    await sleep(Math.min(60_000, Math.max(backoff[attempt]!, after)));
  }
}

/** One sync run. Returns true when the site's content changed (and a rebuild ran). */
export async function syncShowcases(
  cfg: Config,
  state: State,
  etag: { value?: string },
  deps: SyncDeps = {},
) {
  const f = deps.fetchImpl ?? fetch;
  const sleep = deps.sleep ?? pause;
  let downloads = 0;
  const auth = { Authorization: `Bearer ${cfg.crmToken}` };
  const now = new Date().toISOString();
  let res: Response;
  try {
    res = await f(`${cfg.crmBase}/showcases`, {
      headers: { ...auth, ...(etag.value ? { 'If-None-Match': etag.value } : {}) },
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    state.sync = { lastSyncAt: now, lastSyncStatus: 'failed', lastErrorCode: 'unavailable' };
    return false;
  }
  if (res.status === 304) {
    state.sync = { lastSyncAt: now, lastSyncStatus: 'notModified' };
    return false;
  }
  if (!res.ok) {
    const code =
      ((await res.json().catch(() => ({}))) as { error?: { code?: string } }).error?.code ??
      String(res.status);
    state.sync = { lastSyncAt: now, lastSyncStatus: 'failed', lastErrorCode: code };
    return false; // SF-07: last good copy stays
  }
  const feed = (await res.json()) as { items: FeedItem[] };
  etag.value = res.headers.get('etag') ?? undefined;
  const local = readLocal(cfg.contentDir);
  mkdirSync(cfg.contentDir, { recursive: true });
  let changed = false;
  const inFeed = new Set<string>();

  for (const item of feed.items) {
    inFeed.add(item.id);
    const have = local.get(item.id);
    const hash = contentHash(item);
    if (have && have.updatedAt === item.updatedAt && have.sourceHash === hash) {
      state.showcases.set(item.id, {
        ...(state.showcases.get(item.id) ?? { imagesOk: true, state: 'live', showcaseId: item.id }),
        sourceUpdatedAt: item.updatedAt,
      });
      continue;
    }
    state.showcases.set(item.id, {
      showcaseId: item.id,
      state: 'pendingSync',
      sourceUpdatedAt: item.updatedAt,
      imagesOk: false,
      liveSince: have ? state.showcases.get(item.id)?.liveSince : undefined,
    });
    const dir = join(cfg.imagesDir, item.id);
    const staged: { path: string; bytes: Buffer; url: string }[] = [];
    let imagesOk = true;
    for (const img of item.images) {
      const ext = img.contentType === 'image/webp' ? 'webp' : 'jpg';
      const name = `${img.sha256.slice(0, 16)}.${ext}`; // once per sha256 (rule 2)
      const path = join(dir, name);
      if (existsSync(path)) {
        staged.push({ path, bytes: Buffer.alloc(0), url: `${cfg.imagesUrlBase}/${item.id}/${name}` });
        continue;
      }
      try {
        // Space the downloads so a big sync stays under the CRM door's 30 requests a minute.
        if (downloads++ > 0 && cfg.syncGapMs > 0) await sleep(cfg.syncGapMs);
        const bytes = await fetchImage(f, img.url, auth, sleep);
        if (createHash('sha256').update(bytes).digest('hex') !== img.sha256) throw new Error('hash');
        staged.push({ path, bytes, url: `${cfg.imagesUrlBase}/${item.id}/${name}` });
      } catch {
        imagesOk = false; // SF-08 / rule 3: a partial download does not go live
        break;
      }
    }
    if (!imagesOk) {
      state.showcases.set(item.id, {
        ...state.showcases.get(item.id)!,
        imagesOk: false,
        state: have ? 'live' : 'pendingSync',
      });
      continue;
    }
    mkdirSync(dir, { recursive: true });
    for (const s of staged) if (s.bytes.length) writeFileSync(s.path, s.bytes);
    // A photo taken off the showcase in the CRM is no longer served by the website.
    const keep = new Set(staged.map((s) => s.path));
    for (const f of readdirSync(dir)) if (!keep.has(join(dir, f))) rmSync(join(dir, f), { force: true });
    const copy: LocalShowcase = {
      id: item.id,
      slug: have?.slug ?? slugFor(item),
      updatedAt: item.updatedAt,
      title: item.title,
      summary: item.summary,
      place: item.place,
      year: item.year,
      ...(item.contractorName ? { contractorName: item.contractorName } : {}),
      imagePaths: staged.map((s) => s.url),
      imageHashes: item.images.map((i) => i.sha256),
      imageSizes: item.images.map((i) => [i.width, i.height]),
      sourceHash: hash,
    };
    writeFileSync(join(cfg.contentDir, `${copy.slug}.json`), JSON.stringify(copy, null, 2));
    state.showcases.set(item.id, {
      showcaseId: item.id,
      state: 'live',
      liveSince: now,
      sourceUpdatedAt: item.updatedAt,
      imagesOk: true,
    });
    changed = true;
  }
  // Rule 1 / SF-05: anything missing from the feed is removed in this sync.
  for (const [id, s] of local) {
    if (inFeed.has(id)) continue;
    rmSync(join(cfg.contentDir, `${s.slug}.json`), { force: true });
    rmSync(join(cfg.imagesDir, id), { recursive: true, force: true });
    state.showcases.set(id, {
      showcaseId: id,
      state: 'removed',
      imagesOk: true,
      sourceUpdatedAt: s.updatedAt,
    });
    changed = true;
  }
  state.sync = { lastSyncAt: now, lastSyncStatus: 'ok' };
  if (changed && deps.rebuild) await deps.rebuild();
  return changed;
}
