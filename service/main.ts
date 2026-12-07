/** Start the site service: HTTP on localhost for nginx, plus the showcase sync every SYNC_MINUTES. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { syncShowcases } from './showcases.ts';

const cfg = loadConfig();
if (!cfg.crmToken || !cfg.jarvisToken) {
  console.error('CRM_TOKEN_WEBSITE and WEB_TOKEN_JARVIS must be set.');
  process.exit(1);
}
const { app, state } = buildApp(cfg);
const run = promisify(execFile);
const rebuild = async () => {
  if (!cfg.rebuildCmd) return;
  const [cmd, ...args] = cfg.rebuildCmd.split(' ');
  await run(cmd, args, { timeout: 300_000 });
};
const etag: { value?: string } = {};
const sync = () =>
  syncShowcases(cfg, state, etag, { rebuild }).catch((e: Error) => {
    state.sync = { lastSyncAt: new Date().toISOString(), lastSyncStatus: 'failed', lastErrorCode: e.name };
  });
await app.listen({ port: cfg.port, host: cfg.host });
console.log(`site service on ${cfg.host}:${cfg.port}`);
void sync();
setInterval(sync, cfg.syncMinutes * 60_000);
