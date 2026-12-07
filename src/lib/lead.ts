export interface LeadInput {
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  message?: string;
}

/** Same e-mail shape as crm-lead-intake: ≤ 254 chars, one @, a domain with a dot. */
export function isEmail(v: string): boolean {
  const s = v.trim();
  if (s.length > 254) return false;
  const parts = s.split('@');
  return parts.length === 2 && parts[0].length > 0 && /^[^\s.]+(\.[^\s.]+)+$/.test(parts[1]);
}

export function validateLead(x: LeadInput): null | 'required' | 'email' {
  if (!x.name.trim() || !x.email.trim()) return 'required';
  if (!isEmail(x.email)) return 'email';
  return null;
}

/** R-F2: the visitor's text, ready in their own e-mail program, when sending fails. */
export function buildMailto(to: string, kind: 'quote' | 'freelancer', x: LeadInput): string {
  const subject = kind === 'quote' ? 'Quote request / Offerteaanvraag' : 'Application / Aanmelding';
  const body = [x.name, x.email, x.phone, x.companyName, '', x.message]
    .filter((l) => l !== undefined)
    .join('\n')
    .trim();
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
