/** Site service settings, from the environment only (tokens never in code, logs or commits; contracts C2). */
export interface Config {
  port: number;
  host: string;
  crmBase: string;
  crmToken: string;
  jarvisToken: string;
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
    jarvisToken: env.WEB_TOKEN_JARVIS ?? '',
    contentDir: env.SHOWCASE_CONTENT_DIR ?? 'content/showcases',
    imagesDir: env.SHOWCASE_IMAGES_DIR ?? 'public/showcases',
    imagesUrlBase: env.SHOWCASE_IMAGES_URL ?? '/showcases',
    rebuildCmd: env.REBUILD_CMD ?? '',
    syncMinutes: Number(env.SYNC_MINUTES ?? 15),
    buildVersion: env.BUILD_VERSION ?? 'dev',
    builtAt: env.BUILT_AT ?? new Date().toISOString(),
    placeholdersInBuild: Number(env.PLACEHOLDERS_IN_BUILD ?? 0),
    retryBudgetMs: Number(env.RETRY_BUDGET_MS ?? 10_000),
    syncGapMs: Number(env.SYNC_GAP_MS ?? 3_000),
  };
}
