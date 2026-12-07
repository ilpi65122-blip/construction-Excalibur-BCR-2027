import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findPlaceholderRefs } from '../../scripts/check-placeholders.mjs';

const site = (files: Record<string, string>) => {
  const d = mkdtempSync(join(tmpdir(), 'site-'));
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(join(d, p, '..'), { recursive: true });
    writeFileSync(join(d, p), c);
  }
  return d;
};

describe('R-PH1 placeholder guard', () => {
  it('passes a clean site', () => {
    expect(findPlaceholderRefs(site({ 'en/index.html': '<h1>Excalibur BCR</h1>' }))).toEqual([]);
  });
  it('finds an image reference, a marker and the word', () => {
    const hits = findPlaceholderRefs(
      site({
        'en/index.html': '<img src="/assets/placeholder/PH-TOWER-DUSK.svg">',
        'nl/index.html': '<span data-placeholder="PH-VAN-3D">x</span>',
        'en/imprint/index.html': '<dd>PLACEHOLDER</dd>',
      }),
    );
    expect(hits).toHaveLength(3);
  });
  it('does not count the placeholder files themselves', () => {
    expect(findPlaceholderRefs(site({ 'assets/placeholder/PH-1.svg': 'PLACEHOLDER' }))).toEqual([]);
  });
});
