import type { Lang } from './i18n';

/** Published copy of a showcase (website-showcase-feed/v1), stored by the site service in content/showcases/. */
export interface Showcase {
  slug: string;
  title: Record<Lang, string>;
  summary: Record<Lang, string>;
  place: string;
  year: number;
  imagePaths: string[];
  contractorName?: string | null;
}

const files = import.meta.glob<Showcase>('../../content/showcases/*.json', {
  eager: true,
  import: 'default',
});
export const SHOWCASES: Showcase[] = Object.values(files).sort((a, b) => b.year - a.year);
