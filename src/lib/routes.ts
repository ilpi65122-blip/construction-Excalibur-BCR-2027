/** Languages, pages and translated slugs. No JSON imports here, so tests can load it directly. */
export const LANGS = ['en', 'nl', 'pl'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en';

export const PAGES = [
  'home',
  'about',
  'contractors',
  'freelancers',
  'projects',
  'contact',
  'privacy',
  'imprint',
] as const;
export type PageKey = (typeof PAGES)[number];

/** Translated slugs per language (spec: "Page slugs are translated"). '' is the language root. */
export const SLUGS: Record<Lang, Record<PageKey, string>> = {
  en: {
    home: '',
    about: 'about',
    contractors: 'contractors',
    freelancers: 'freelancers',
    projects: 'projects',
    contact: 'contact',
    privacy: 'privacy',
    imprint: 'imprint',
  },
  nl: {
    home: '',
    about: 'over-ons',
    contractors: 'opdrachtgevers',
    freelancers: 'zzp',
    projects: 'projecten',
    contact: 'contact',
    privacy: 'privacy',
    imprint: 'colofon',
  },
  pl: {
    home: '',
    about: 'o-nas',
    contractors: 'dla-wykonawcow',
    freelancers: 'wspolpraca',
    projects: 'projekty',
    contact: 'kontakt',
    privacy: 'prywatnosc',
    imprint: 'nota-prawna',
  },
};

export function isLang(x: string | undefined): x is Lang {
  return !!x && (LANGS as readonly string[]).includes(x);
}

/** Path of a page in a language, always with a trailing slash. */
export function pathFor(lang: Lang, page: PageKey, sub?: string): string {
  const slug = SLUGS[lang][page];
  const parts = [lang, slug, sub].filter(Boolean);
  return `/${parts.join('/')}/`;
}
