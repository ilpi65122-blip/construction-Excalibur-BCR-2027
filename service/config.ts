/** Site service settings, from the environment only (tokens never in code, logs or commits; contracts C2). */
import { createHash } from 'node:crypto';

export const sha256Hex = (v: string) => createHash('sha256').update(v).digest('hex');

export interface Config {
  port: number;
  host: string;
  crmBase: string;
  crmToken: string;
  /** SHA-256 (hex) of the accepted JARVIS tokens: current and, during rotation, next (contracts C2). */
  jarvisTokenHashes: string[];
  contentDir: string;
  imagesDir: string;
  imagesUrlBase: string;
  rebuildCmd: string;
  syncMinutes: number;
  buildVersion: string;
  builtAt: string;
  placeholdersInBuild: number;
  /** Total time the visitor waits while the service retries the CRM (crm-lead-intake: 10 s). */
  retryBudgetMs: number;
  /** Pause between image downloads in a sync, so the sync stays under the CRM's 30 requests a minute and leaves room for leads. */
  syncGapMs: number;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  return {
    port: Number(env.PORT ?? 8787),
    host: env.HOST ?? '127.0.0.1', // behind nginx only
    crmBase: (env.CRM_BASE ?? 'https://crm.excalibur-bcr.online/api/v1').replace(/\/$/, ''),
    crmToken: env.CRM_TOKEN_WEBSITE ?? '',
    // C2: the producer keeps only a SHA-256 hash. WEB_TOKEN_JARVIS_SHA256 holds one or two hashes
    // (comma-separated, for rotation); a plain WEB_TOKEN_JARVIS is hashed here and not kept.
    jarvisTokenHashes: [
      ...(env.WEB_TOKEN_JARVIS_SHA256 ?? '')
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean),
      ...(env.WEB_TOKEN_JARVIS ? [sha256Hex(env.WEB_TOKEN_JARVIS)] : []),
    ],
    contentDir: env.SHOWCASE_CONTENT_DIR ?? 'content/showcases',
    imagesDir: env.SHOWCASE_IMAGES_DIR ?? 'public/showcases',
    imagesUrlBase: env.SHOWCASE_IMAGES_URL ?? '/showcases',
    rebuildCmd: env.REBUILD_CMD ?? '',
    syncMinutes: Number(env.SYNC_MINUTES ?? 15),
    buildVersion: env.BUILD_VERSION || 'dev', // empty counts as unset: C1 always has a value
    builtAt: env.BUILT_AT || `${new Date().toISOString().slice(0, 19)}Z`,
    placeholdersInBuild: Number(env.PLACEHOLDERS_IN_BUILD || 0),
    retryBudgetMs: Number(env.RETRY_BUDGET_MS ?? 10_000),
    syncGapMs: Number(env.SYNC_GAP_MS ?? 3_000),
  };
}

/** Start-up checks: what goes out through the JARVIS door must already have the contract's format. */
export function configProblems(cfg: Config): string[] {
  const out: string[] = [];
  if (!cfg.crmToken) out.push('CRM_TOKEN_WEBSITE must be set.');
  if (!cfg.jarvisTokenHashes.length) out.push('WEB_TOKEN_JARVIS_SHA256 (or WEB_TOKEN_JARVIS) must be set.');
  if (cfg.jarvisTokenHashes.some((h) => !/^[0-9a-f]{64}$/.test(h)))
    out.push('WEB_TOKEN_JARVIS_SHA256 must be 64 hex characters (two may be given, comma-separated).');
  if (cfg.jarvisTokenHashes.length > 2) out.push('At most two JARVIS tokens (current and next).');
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(cfg.builtAt) ||
    Number.isNaN(Date.parse(cfg.builtAt))
  )
    out.push('BUILT_AT must be an ISO 8601 UTC time ending in Z, e.g. 2027-01-15T10:00:00Z.');
  if (!Number.isInteger(cfg.placeholdersInBuild) || cfg.placeholdersInBuild < 0)
    out.push('PLACEHOLDERS_IN_BUILD must be a whole number, 0 or more.');
  if (!/^[\x21-\x7e]{1,64}$/.test(cfg.buildVersion))
    out.push('BUILD_VERSION must be 1 to 64 visible characters.');
  return out;
}
