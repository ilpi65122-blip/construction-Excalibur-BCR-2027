import en from '../../locales/en.json';
import nl from '../../locales/nl.json';
import pl from '../../locales/pl.json';

import { DEFAULT_LANG, isLang, type Lang } from './routes';
export * from './routes';

export const MESSAGES: Record<Lang, Record<string, string>> = { en, nl, pl };

/** Translation; English is the runtime fallback (R-L1). A key missing everywhere throws at build time. */
export function t(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const raw = MESSAGES[lang][key] ?? MESSAGES[DEFAULT_LANG][key];
  if (raw === undefined) throw new Error(`Missing translation key: ${key}`);
  return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : raw;
}

/** Translator bound to one language, for components. */
export const useT = (lang: Lang) => (key: string, vars?: Record<string, string | number>) =>
  t(lang, key, vars);

/** Pick /nl/ or /pl/ from the browser's languages, else /en/ (R-L1 redirect at /). */
export function preferredLang(accept: readonly string[]): Lang {
  for (const tag of accept) {
    const base = tag.toLowerCase().split('-')[0];
    if (isLang(base)) return base;
  }
  return DEFAULT_LANG;
}
