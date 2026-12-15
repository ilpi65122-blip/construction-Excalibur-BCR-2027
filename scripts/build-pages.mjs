// WEB-0022: preview copy of the built site for GitHub Pages, served under a sub-path.
// Usage: npm run build && node scripts/build-pages.mjs <base> [out]   e.g. /excalibur-bcr-preview/
// Rewrites root-absolute URLs in HTML/CSS/JS to the base, adds noindex (preview only) and .nojekyll.
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const base = (process.argv[2] ?? '').replace(/\/?$/, '/');
const out = process.argv[3] ?? 'dist-pages';
if (!/^\/[\w.-]+\/$/.test(base)) throw new Error('base must look like /repo-name/');
rmSync(out, { recursive: true, force: true });
cpSync('dist', out, { recursive: true });

const root = base.slice(0, -1); // "/repo"
const files = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

let changed = 0;
for (const f of files(out)) {
  if (!/\.(html|css|js|webmanifest|json|svg)$/.test(f)) continue;
  const src = readFileSync(f, 'utf8');
  let s = src
    // attributes: href="/x", src="/x", action="/x", poster="/x", content="0; url=/x"
    .replace(/(\b(?:href|src|action|poster|data-src)=["'])\/(?!\/)/g, `$1${base}`)
    .replace(/(url=)\/(?!\/)/g, `$1${base}`)
    // srcset lists
    .replace(/(\bsrcset=["'])([^"']*)/g, (_, a, list) => a + list.replace(/(^|,\s*)\/(?!\/)/g, `$1${base}`))
    // CSS url(/x) and url("/x")
    .replace(/url\((["']?)\/(?!\/)/g, `url($1${base}`)
    // root language redirect and JS string literals that start with a site path
    .replace(/(["'`])\/(?=(?:en|nl|pl|assets|_astro|api)\/|["'`]\s*\+)/g, `$1${base}`);
  if (f.endsWith('.webmanifest') || f.endsWith('.json'))
    s = s.replace(/("(?:start_url|scope|src)"\s*:\s*")\/(?!\/)/g, `$1${base}`);
  if (f.endsWith('.html') && !s.includes('name="robots"'))
    s = s.replace('<head>', '<head><meta name="robots" content="noindex, nofollow">');
  if (s !== src) {
    writeFileSync(f, s);
    changed++;
  }
}
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Pages copy in ${out} for ${root}: ${changed} files rewritten.`);
