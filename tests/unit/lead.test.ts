import { describe, expect, it } from 'vitest';
import { buildMailto, isEmail, validateLead } from '../../src/lib/lead';

describe('R-F1 form checks', () => {
  it('needs a name and a valid e-mail', () => {
    expect(validateLead({ name: '', email: 'a@b.nl' })).toBe('required');
    expect(validateLead({ name: 'Jan', email: 'jan@' })).toBe('email');
    expect(validateLead({ name: 'Jan', email: 'jan@bouw.nl' })).toBeNull();
  });
  it('e-mail shape matches the lead-intake contract', () => {
    expect(isEmail('a@b.nl')).toBe(true);
    expect(isEmail('a@b')).toBe(false);
    expect(isEmail('a@@b.nl')).toBe(false);
    expect(isEmail(`${'x'.repeat(250)}@b.nl`)).toBe(false);
  });
});

describe('R-F2 e-mail fallback', () => {
  it('carries the visitor text', () => {
    const href = buildMailto('info@excalibur-bcr.nl', 'quote', {
      name: 'Jan',
      email: 'jan@bouw.nl',
      message: '400 m² wanden',
    });
    expect(href.startsWith('mailto:info@excalibur-bcr.nl?subject=')).toBe(true);
    expect(decodeURIComponent(href)).toContain('400 m² wanden');
  });
});
