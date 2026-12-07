import { describe, expect, it } from 'vitest';
import { LANGS, MESSAGES, PAGES, SLUGS, pathFor, preferredLang, t } from '../../src/lib/i18n';

describe('R-L1 translations', () => {
  const en = Object.keys(MESSAGES.en).sort();
  it.each(LANGS)('%s has exactly the English keys, none empty', (lang) => {
    expect(Object.keys(MESSAGES[lang]).sort()).toEqual(en);
    for (const [k, v] of Object.entries(MESSAGES[lang])) expect(v.trim(), k).not.toBe('');
  });
  it('every translation key used in the source exists', async () => {
    const { readFileSync, readdirSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const files: string[] = [];
    const walk = (d: string) =>
      readdirSync(d).forEach((n) => {
        const p = join(d, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(astro|ts)$/.test(n)) files.push(p);
      });
    walk('src');
    const used = new Set<string>();
    for (const f of files) {
      for (const m of readFileSync(f, 'utf8').matchAll(/\b_?t?\(\s*(?:lang,\s*)?'([a-z][\w]*\.[\w.]+)'/g))
        used.add(m[1]);
    }
    for (const k of used) expect(MESSAGES.en[k], k).toBeDefined();
  });
  it('falls back to English and fills variables', () => {
    expect(t('nl', 'home.floors.level', { n: '03' })).toBe('Verdieping 03');
    expect(t('pl', 'footer.rights', { year: 2027 })).toBe('© 2027 Excalibur BCR');
    expect(() => t('en', 'no.such.key')).toThrow(/Missing translation key/);
  });
});

describe('pages and slugs', () => {
  it.each(LANGS)('%s slugs are unique and URL-safe', (lang) => {
    const slugs = PAGES.map((p) => SLUGS[lang][p]).filter(Boolean);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
  it('builds paths with a trailing slash', () => {
    expect(pathFor('en', 'home')).toBe('/en/');
    expect(pathFor('nl', 'contractors')).toBe('/nl/opdrachtgevers/');
    expect(pathFor('pl', 'projects', 'hotel-utrecht')).toBe('/pl/projekty/hotel-utrecht/');
  });
  it('picks nl or pl from the browser, else en', () => {
    expect(preferredLang(['nl-NL', 'en'])).toBe('nl');
    expect(preferredLang(['de-DE', 'pl'])).toBe('pl');
    expect(preferredLang(['fr-FR'])).toBe('en');
    expect(preferredLang([])).toBe('en');
  });
});
