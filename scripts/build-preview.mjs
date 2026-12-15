// WEB-0023: a copy of the built site that runs under a sub-path (GitHub Pages), in dist-preview/.
// Usage: npm run build:preview -- https://<user>.github.io/<repo>/
// Differences from production: paths get the sub-path, search engines are kept out, forms do not send.
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const target = new URL(process.argv[2] ?? 'https://ilpi65122-blip.github.io/excalibur-bcr-website/');
const base = target.pathname.replace(/\/$/, '');
const out = 'dist-preview';
const SITE = 'https://www.excalibur-bcr.nl';

rmSync(out, { recursive: true, force: true });
cpSync('dist', out, { recursive: true });

const top = readdirSync(out).map((n) => n.replace(/\./g, '\\.'));
// a root path is "/<something in dist>" right after a quote, bracket, space or comma
const rootPath = new RegExp(`(["'\`(\\s,]|&quot;|&#39;|&#34;)/(?=(?:${top.join('|')})(?:[/"'\`)\\s?#&]|$))`, 'g');

const note = Object.fromEntries(
  ['en', 'nl', 'pl'].map((l) => [l, JSON.parse(readFileSync(`locales/${l}.json`, 'utf8'))['form.preview']]),
);
const formScript = `<script>document.addEventListener('submit',function(e){var f=e.target;if(!f.matches('form[data-lead-form]'))return;e.preventDefault();e.stopImmediatePropagation();var s=f.querySelector('.status');s.dataset.state='error';s.textContent=${JSON.stringify(note)}[document.documentElement.lang]},true)</script>`;

for (const entry of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  const ext = extname(file);
  if (!['.html', '.css', '.js', '.webmanifest'].includes(ext)) continue;
  let s = readFileSync(file, 'utf8').replace(rootPath, `$1${base}/`);
  if (ext === '.html') {
    s = s
      .replace(/<link rel="(?:canonical|alternate|sitemap)"[^>]*>/g, '')
      .replaceAll(`${SITE}/`, target.href)
      .replace("location.replace('/' +", `location.replace('${base}/' +`)
      .replace(/url=\/en\//, `url=${base}/en/`)
      .replace(/<head>/, '<head><meta name="robots" content="noindex">')
      .replace('</body>', `${formScript}</body>`);
  }
  writeFileSync(file, s);
}
for (const n of readdirSync(out)) if (/^sitemap.*\.xml$|^robots\.txt$/.test(n)) rmSync(join(out, n));
writeFileSync(join(out, '.nojekyll'), '');
console.log(`${out} is ready for ${target.href}`);
