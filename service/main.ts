/** Start the site service: HTTP on localhost for nginx, plus the showcase sync every SYNC_MINUTES. */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { buildApp } from './app.ts';
import { configProblems, loadConfig } from './config.ts';
import { syncShowcases } from './showcases.ts';
import { isoNow } from './state.ts';

const cfg = loadConfig();
const problems = configProblems(cfg);
if (problems.length) {
  for (const p of problems) console.error(p);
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
    state.syncFailed(isoNow(), e.name);
  });
await app.listen({ port: cfg.port, host: cfg.host });
console.log(`site service on ${cfg.host}:${cfg.port}`);
void sync();
setInterval(sync, cfg.syncMinutes * 60_000);
