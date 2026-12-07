// R-V1 visual check: every page at 375 px and 1440 px in the three tiers (en), plus the home page in nl and pl.
// Usage: npm run build && node scripts/visual-check.mjs [outDir]   (serves dist/ itself on port 4330)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'visual-check';
mkdirSync(out, { recursive: true });
const server = spawn('node', ['scripts/serve-dist.mjs', '4330'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
const base = 'http://localhost:4330';
const en = ['/en/', '/en/about/', '/en/contractors/', '/en/freelancers/', '/en/projects/', '/en/contact/', '/en/privacy/', '/en/imprint/'];
const tiers = {
  static: { reducedMotion: 'reduce' },
  lite: { reducedMotion: 'no-preference', init: () => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }) },
  full: { reducedMotion: 'no-preference' },
};
const browser = await chromium.launch();
const problems = [];
const shoot = async (path, width, tierName) => {
  const t = tiers[tierName];
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 812 : 900 }, reducedMotion: t.reducedMotion });
  if (t.init) await ctx.addInitScript(t.init);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${path} ${width} ${tierName}: ${e.message}`));
  await page.goto(base + path, { waitUntil: 'networkidle' });
  // scroll through once so lazy images load
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) problems.push(`${path} ${width} ${tierName}: horizontal overflow`);
  const name = `${path.replace(/\//g, '_').replace(/^_|_$/g, '') || 'root'}-${width}-${tierName}.png`;
  await page.screenshot({ path: `${out}/${name}`, fullPage: tierName === 'static' });
  await ctx.close();
};
for (const path of en) for (const w of [375, 1440]) for (const tier of Object.keys(tiers)) await shoot(path, w, tier);
for (const path of ['/nl/', '/pl/']) for (const w of [375, 1440]) await shoot(path, w, 'static');
await browser.close();
server.kill();
console.log(problems.length ? `Problems:\n${problems.join('\n')}` : 'Visual check: no page errors, no horizontal overflow.');
process.exit(problems.length ? 1 : 0);
