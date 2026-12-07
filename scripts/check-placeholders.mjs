// R-PH1: the production build fails while any built file references a placeholder.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.webmanifest', '.svg']);
const PATTERNS = [/\/assets\/placeholder\//, /data-placeholder=/, /\bPLACEHOLDER\b/];

/** @param {string} dir @returns {{file: string, match: string}[]} */
export function findPlaceholderRefs(dir) {
  const hits = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) {
        if (p.includes(join('assets', 'placeholder'))) continue; // the files themselves are not references
        walk(p);
      } else if (TEXT.has(extname(name))) {
        const text = readFileSync(p, 'utf8');
        for (const re of PATTERNS) {
          const m = text.match(re);
          if (m) hits.push({ file: p, match: m[0] });
        }
      }
    }
  };
  walk(dir);
  return hits;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ?? 'dist';
  const hits = findPlaceholderRefs(dir);
  if (hits.length) {
    console.error(`Production build blocked: ${hits.length} placeholder reference(s) (R-PH1).`);
    for (const h of hits.slice(0, 50)) console.error(`  ${h.file}: ${h.match}`);
    process.exit(1);
  }
  console.log('No placeholders referenced. OK for production.');
}
