// Desktop start/stop button for Excalibur BCR on Geo's PC (HUB-0016).
//   node launcher.mjs start [--no-browser]   node launcher.mjs stop
// Runs from .local/launcher (desktop/install.mjs copies it there), so switching branches in the
// working checkout never breaks the button. Everything it makes stays in .local/ (git-ignored):
// apps/ (own clones of main), pgsql/ + pgdata/ (private PostgreSQL), logs/, settings.json (secrets).
// Local trial only: every server listens on this PC, nothing is sent, JARVIS shows its demo set.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createConnection } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = dirname(here);
const at = (...p) => join(root, ...p);
const PORT = { website: 4329, crm: 4330, crmApi: 4331, siteService: 4332, jarvis: 4004, db: 5442 };
const REPOS = {
  website: 'construction-Excalibur-BCR-2027',
  crm: 'construction-Exc-BCR-CRM',
  jarvis: 'construction-Exc-BCR-JARVIS',
};
const NAMES = { website: 'website', crm: 'CRM', jarvis: 'JARVIS' };
const CHECKS = {
  Website: `http://127.0.0.1:${PORT.website}/en/`,
  CRM: `http://127.0.0.1:${PORT.crm}/api/v1/health`,
  JARVIS: `http://127.0.0.1:${PORT.jarvis}/`,
};
const LOGIN_EMAIL = 'geo@excalibur.local';
const say = (text) => console.log(`  ${text}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const readJson = (file, fallback) =>
  existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : fallback;

/** Runs a tool to its end; its output goes to a log, and the log's name into the error. */
function run(log, file, args, opts = {}) {
  const out = openSync(at('logs', log), 'a');
  const r = spawnSync(file, args, { windowsHide: true, ...opts, stdio: ['ignore', out, out] });
  if (r.status !== 0) throw new Error(`A step failed. Details are in ${at('logs', log)}`);
}

async function answers(url) {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(3000) })).ok;
  } catch {
    return false;
  }
}

const portBusy = (port) =>
  new Promise((resolve) => {
    const s = createConnection({ port, host: '127.0.0.1' });
    s.once('connect', () => (s.destroy(), resolve(true)));
    s.once('error', () => resolve(false));
  });

function settings() {
  const file = at('settings.json');
  const s = readJson(file, {});
  s.dbPassword ??= randomBytes(18).toString('hex');
  s.crmDataKey ??= randomBytes(32).toString('base64');
  s.crmLoginPassword ??= randomBytes(9).toString('hex');
  s.jarvisWebToken ??= randomBytes(24).toString('hex');
  const save = () => writeFileSync(file, JSON.stringify(s, null, 2));
  save();
  return { s, save };
}

// --- Apps: own clones of main, updated and rebuilt at each start -------------------------------

const GIT_ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
const git = (app, ...args) =>
  execFileSync('git', ['-C', at('apps', app), ...args], {
    env: GIT_ENV,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 90_000,
    windowsHide: true,
  }).trim();

function build(app, commit) {
  const cwd = at('apps', app);
  const log = `build-${app}.log`;
  git(app, 'checkout', '-q', '--force', '--detach', commit);
  const lock = createHash('sha256')
    .update(readFileSync(join(cwd, 'package-lock.json')))
    .digest('hex');
  const stamp = join(cwd, 'node_modules', '.installed-lock');
  if (!existsSync(stamp) || readFileSync(stamp, 'utf8') !== lock) {
    run(log, 'npm ci --no-audit --no-fund', [], { cwd, shell: true });
    writeFileSync(stamp, lock);
  }
  run(log, 'npm run build', [], { cwd, shell: true });
}

function prepareApp(app) {
  const name = NAMES[app];
  if (!existsSync(at('apps', app, '.git'))) {
    say(`Getting the ${name} (first time only) ...`);
    mkdirSync(at('apps'), { recursive: true });
    const url = `https://github.com/ilpi65122-blip/${REPOS[app]}.git`;
    run(`build-${app}.log`, 'git', ['clone', '-q', '--depth', '1', url, at('apps', app)], {
      env: GIT_ENV,
    });
  }
  const builtFile = at('apps', `${app}.built`);
  const built = existsSync(builtFile) ? readFileSync(builtFile, 'utf8') : '';
  let newest = built;
  try {
    git(app, 'fetch', '-q', '--depth', '1', 'origin', 'main');
    newest = git(app, 'rev-parse', 'FETCH_HEAD');
  } catch {
    if (!built) newest = git(app, 'rev-parse', 'HEAD');
    say(`No connection to GitHub: using the ${name} version already on this PC.`);
  }
  if (newest === built) return;
  say(`Preparing the newest ${name} (can take a few minutes) ...`);
  try {
    build(app, newest);
    writeFileSync(builtFile, newest);
  } catch (error) {
    if (!built) throw error;
    say(`The newest ${name} could not be prepared; going back to the previous version.`);
    build(app, built);
  }
}

// --- Private PostgreSQL ------------------------------------------------------------------------

const pgTool = (name) => at('pgsql', 'bin', `${name}.exe`);

/** pg_ctl gets its own hidden console, so the database survives this window. */
const pgCtl = (...args) =>
  new Promise((resolve, reject) => {
    const p = spawn(pgTool('pg_ctl'), args, { detached: true, windowsHide: true, stdio: 'ignore' });
    p.once('error', reject);
    p.once('exit', resolve);
  });

async function startDatabase(s) {
  if (!existsSync(pgTool('pg_ctl'))) throw new Error(`The database program is missing from ${at('pgsql')}`);
  if (!existsSync(at('pgdata', 'PG_VERSION'))) {
    say('Creating the local database (first time only) ...');
    const pw = at('pw.tmp');
    writeFileSync(pw, s.dbPassword);
    try {
      const auth = ['-U', 'excalibur', '-A', 'scram-sha-256', `--pwfile=${pw}`];
      run('database-setup.log', pgTool('initdb'), ['-D', at('pgdata'), ...auth, '-E', 'UTF8', '--locale=C']);
    } finally {
      rmSync(pw, { force: true });
    }
  }
  if ((await pgCtl('status', '-D', at('pgdata'))) === 0) return;
  if (await portBusy(PORT.db)) throw new Error(`Another program uses port ${PORT.db} on this PC.`);
  const options = `-p ${PORT.db} -c listen_addresses=127.0.0.1`;
  const args = ['start', '-w', '-t', '60', '-D', at('pgdata'), '-l', at('logs', 'database.log'), '-o', options];
  if ((await pgCtl(...args)) !== 0) {
    throw new Error(`The database did not start. Details are in ${at('logs', 'database.log')}`);
  }
}

const dbUrl = (s, name) => `postgres://excalibur:${s.dbPassword}@127.0.0.1:${PORT.db}/${name}`;

async function ensureDatabases(s) {
  const pg = createRequire(at('apps', 'crm', 'package.json'))('pg');
  const client = new pg.Client({ connectionString: dbUrl(s, 'postgres') });
  await client.connect();
  try {
    for (const name of ['excalibur_crm', 'jarvis_demo']) {
      const found = await client.query('select 1 from pg_database where datname = $1', [name]);
      if (!found.rowCount) await client.query(`create database ${name}`);
    }
  } finally {
    await client.end();
  }
}

function prepareCrm({ s, save }) {
  const cwd = at('apps', 'crm');
  const env = { ...process.env, DATABASE_URL: dbUrl(s, 'excalibur_crm') };
  run('crm-setup.log', process.execPath, ['dist/cli/migrate.js'], { cwd, env });
  if (!s.crmUserMade) {
    const who = ['--email', LOGIN_EMAIL, '--name', 'Geo', '--role', 'owner', '--lang', 'en'];
    run('crm-setup.log', process.execPath, ['dist/cli/create-user.js', ...who], {
      cwd,
      env: { ...env, CRM_NEW_USER_PASSWORD: s.crmLoginPassword },
    });
    s.crmUserMade = true;
    save();
  }
  if (!s.crmWebsiteToken) {
    const args = ['dist/cli/create-door-token.js', '--consumer', 'website', '--scopes', 'leads:create,showcases:read'];
    const opts = { cwd, env, encoding: 'utf8', windowsHide: true };
    s.crmWebsiteToken = execFileSync(process.execPath, args, opts).trim();
    save();
  }
}

// --- Background programs -----------------------------------------------------------------------

function startProgram(name, args, cwd, env) {
  const log = openSync(at('logs', `${name}.log`), 'w');
  const p = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    detached: true,
    windowsHide: true,
    stdio: ['ignore', log, log],
  });
  p.unref();
  // Recorded at once, so stop finds it even when a later step fails.
  const pids = readJson(at('running.json'), {});
  writeFileSync(at('running.json'), JSON.stringify({ ...pids, [name]: p.pid }));
}

function startPrograms(s) {
  startProgram('crm', [at('apps', 'crm', 'dist', 'server.js')], at('apps', 'crm'), {
    DATABASE_URL: dbUrl(s, 'excalibur_crm'),
    CRM_DATA_KEY: s.crmDataKey,
    CRM_COOKIE_SECURE: 'false', // plain http on this PC only
    CRM_FILES_DIR: at('crm-files'),
    MAIL_LIVE: 'false',
    NODE_ENV: 'development',
    HOST: '127.0.0.1',
    PORT: String(PORT.crmApi),
  });
  startProgram('site-service', [at('apps', 'website', 'service', 'main.ts')], at('apps', 'website'), {
    CRM_BASE: `http://127.0.0.1:${PORT.crmApi}/api/v1`,
    CRM_TOKEN_WEBSITE: s.crmWebsiteToken,
    WEB_TOKEN_JARVIS: s.jarvisWebToken,
    SHOWCASE_CONTENT_DIR: at('showcases', 'content'),
    SHOWCASE_IMAGES_DIR: at('showcases', 'images'),
    REBUILD_CMD: '',
    HOST: '127.0.0.1',
    PORT: String(PORT.siteService),
  });
  startProgram('jarvis', [at('apps', 'jarvis', 'dist', 'demo.js')], at('apps', 'jarvis'), {
    DEMO_DATABASE_URL: dbUrl(s, 'jarvis_demo'),
    PORT: String(PORT.jarvis),
  });
  startProgram('pages', [join(here, 'pages.mjs')], root, {
    PAGES: JSON.stringify([
      { port: PORT.website, dir: at('apps', 'website', 'dist'), api: PORT.siteService },
      { port: PORT.crm, dir: at('apps', 'crm', 'dist', 'web'), api: PORT.crmApi, singlePage: true },
    ]),
  });
}

/** Stops only what this button started: a recorded pid counts only if its command line is ours. */
async function stopAll() {
  const pids = Object.values(readJson(at('running.json'), {}));
  if (pids.length) {
    const query = `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.ProcessId -in ${pids.join(',')} } | Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress`;
    const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', query], {
      encoding: 'utf8',
      windowsHide: true,
    }).trim();
    for (const p of out ? [JSON.parse(out)].flat() : []) {
      if (!p.CommandLine?.includes(root)) continue;
      try {
        process.kill(p.ProcessId);
      } catch {
        // already gone
      }
    }
    rmSync(at('running.json'), { force: true });
  }
  if (existsSync(at('pgdata', 'postmaster.pid'))) {
    await pgCtl('stop', '-w', '-m', 'fast', '-D', at('pgdata'));
  }
}

function openPage(s) {
  const html = readFileSync(join(here, 'start-page.html'), 'utf8')
    .replace('{{email}}', LOGIN_EMAIL)
    .replace('{{password}}', s.crmLoginPassword);
  writeFileSync(at('start.html'), html);
  if (process.argv.includes('--no-browser')) return;
  // Explorer hands the file to the default browser.
  spawn('explorer.exe', [at('start.html')], { detached: true, stdio: 'ignore' }).unref();
}

const runningNames = async () => {
  const up = await Promise.all(Object.entries(CHECKS).map(async ([n, u]) => ((await answers(u)) ? n : null)));
  return up.filter(Boolean);
};

async function start() {
  const all = Object.keys(CHECKS).length;
  const { s, save } = settings();
  if (existsSync(at('running.json')) && (await runningNames()).length === all) {
    say('Everything is already running. Opening it ...');
    return openPage(s);
  }
  await stopAll();
  await sleep(500);
  for (const [name, port] of Object.entries(PORT)) {
    if (await portBusy(port)) {
      throw new Error(`Another program on this PC uses port ${port} (needed for: ${name}). Close it and try again.`);
    }
  }
  for (const app of Object.keys(REPOS)) prepareApp(app);
  say('Starting the database ...');
  await startDatabase(s);
  await ensureDatabases(s);
  prepareCrm({ s, save });
  say('Starting the website, the CRM and JARVIS ...');
  startPrograms(s);
  let up = [];
  for (let i = 0; i < 60 && up.length < all; i += 1) {
    await sleep(1000);
    up = await runningNames();
  }
  if (up.length < all) {
    const missing = Object.keys(CHECKS).filter((n) => !up.includes(n));
    throw new Error(`${missing.join(' and ')} did not start. Details are in ${at('logs')}`);
  }
  say('Ready. Opening it in your browser ...');
  openPage(s);
}

/** One start or stop at a time: a second double-click while busy only says so. */
function lock() {
  const file = at('busy.lock');
  try {
    writeFileSync(file, String(process.pid), { flag: 'wx' });
  } catch {
    try {
      process.kill(Number(readFileSync(file, 'utf8')), 0);
      return null;
    } catch {
      writeFileSync(file, String(process.pid)); // left over from a closed window
    }
  }
  return () => rmSync(file, { force: true });
}

mkdirSync(at('logs'), { recursive: true });
const action = process.argv[2];
console.log(action === 'stop' ? '\n  Stopping Excalibur BCR ...\n' : '\n  Excalibur BCR is starting. This window closes by itself.\n');
const unlock = lock();
if (!unlock) {
  say('Excalibur BCR is already busy starting or stopping. Please wait a moment.');
  await sleep(4000);
} else {
  try {
    if (action === 'stop') {
      await stopAll();
      say('Stopped. Your CRM data is kept.');
    } else await start();
    unlock();
    await sleep(2500);
  } catch (error) {
    unlock();
    console.error(`\n  It did not work:\n  ${error.message}\n\n  Press Enter to close this window.`);
    process.exitCode = 1;
    if (process.stdin.isTTY) await new Promise((r) => process.stdin.once('data', r));
  }
}
process.exit();
