/** crm-lead-intake v1, website side: map, check, filter spam, forward. Form contents are never stored or logged. */
import { randomUUID } from 'node:crypto';
import type { Config } from './config.ts';
import { amsterdamDate, type FormKind, type Lang, type State } from './state.ts';

export interface LeadBody {
  kind: FormKind;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  message?: string;
  lang: Lang;
}
export interface FieldError {
  field: string;
  code: string;
}

const LANGS = new Set(['en', 'nl', 'pl']);
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/;

/** Map the browser form to exactly the contract's request fields (LI-01, LI-03). `kind` comes from the endpoint. */
export function mapForm(
  endpoint: 'quote' | 'freelancer',
  raw: Record<string, unknown>,
): { body: LeadBody; errors: FieldError[] } {
  // A tab (pasted from a spreadsheet) becomes a space: the contract refuses control characters other than line breaks.
  const str = (k: string) =>
    typeof raw[k] === 'string' ? (raw[k] as string).replace(/\t/g, ' ').trim() : '';
  const lang = LANGS.has(str('lang')) ? (str('lang') as Lang) : 'en';
  const body: LeadBody = {
    kind: endpoint === 'quote' ? 'quote' : 'freelancerApplication',
    name: str('name'),
    email: str('email').toLowerCase(),
    lang,
  };
  for (const k of ['phone', 'companyName', 'message'] as const) if (str(k)) body[k] = str(k); // absent, never "" (C3)
  const errors: FieldError[] = [];
  // Limits count characters (code points), as the CRM does, so an emoji or Polish letter counts once.
  const len = (v: string) => [...v].length;
  if (body.name.length < 1) errors.push({ field: 'name', code: 'required' });
  if (len(body.name) > 120) errors.push({ field: 'name', code: 'tooLong' });
  if (!isEmail(body.email)) errors.push({ field: 'email', code: 'invalid' });
  if (body.phone && (len(body.phone) > 32 || !/^[0-9 +\-()]+$/.test(body.phone)))
    errors.push({ field: 'phone', code: 'invalid' });
  if (body.companyName && len(body.companyName) > 160) errors.push({ field: 'companyName', code: 'tooLong' });
  if (body.message && len(body.message) > 2000) errors.push({ field: 'message', code: 'tooLong' });
  for (const [k, v] of Object.entries(body))
    if (typeof v === 'string' && CONTROL.test(v)) errors.push({ field: k, code: 'invalid' });
  return { body, errors };
}

export function isEmail(v: string): boolean {
  if (v.length > 254) return false;
  const parts = v.split('@');
  return parts.length === 2 && parts[0].length > 0 && /^[^\s.@]+(\.[^\s.@]+)+$/.test(parts[1]);
}

/** LI-07 spam rules: honeypot empty, form open ≥ 3 s, ≤ 5 per IP per hour. */
export class SpamGuard {
  private hits = new Map<string, number[]>();
  private now: () => number;
  constructor(now: () => number = Date.now) {
    this.now = now;
  }
  isSpam(ip: string, raw: Record<string, unknown>): boolean {
    const t = this.now();
    const recent = (this.hits.get(ip) ?? []).filter((x) => t - x < 3_600_000);
    recent.push(t); // every submission counts toward the hourly limit
    this.hits.set(ip, recent);
    if (recent.length > 5) return true;
    if (typeof raw.website === 'string' && raw.website.trim() !== '') return true;
    return typeof raw.openMs !== 'number' || raw.openMs < 3000;
  }
}

export type ForwardResult =
  | { ok: true }
  | { ok: false; reason: 'invalid'; fields: FieldError[] }
  | { ok: false; reason: 'tooLarge' }
  | { ok: false; reason: 'unavailable' };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Forward one lead (C6: same Idempotency-Key on every retry; retry only network, 429, 503; within the budget). */
export async function forwardLead(
  cfg: Config,
  state: State,
  body: LeadBody,
  fetchImpl: typeof fetch = fetch,
): Promise<ForwardResult> {
  const key = randomUUID();
  const started = Date.now();
  const backoff = [1000, 4000, 16000];
  for (let attempt = 0; ; attempt++) {
    const left = cfg.retryBudgetMs - (Date.now() - started);
    let res: Response | undefined;
    try {
      res = await fetchImpl(`${cfg.crmBase}/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.crmToken}`,
          'Idempotency-Key': key,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(Math.max(500, left)),
      });
    } catch {
      res = undefined;
    }
    const now = new Date().toISOString();
    if (res && res.status === 201) {
      Object.assign(state.relay, { crmReachable: true, authProblem: false, lastForwardOkAt: now });
      return { ok: true };
    }
    if (res && (res.status === 401 || res.status === 403)) {
      Object.assign(state.relay, { authProblem: true, lastForwardFailedAt: now });
      return { ok: false, reason: 'unavailable' };
    }
    if (res && res.status === 400) {
      const j = (await res.json().catch(() => ({}))) as { error?: { fields?: FieldError[] } };
      return { ok: false, reason: 'invalid', fields: j.error?.fields ?? [] };
    }
    if (res && res.status === 413) return { ok: false, reason: 'tooLarge' };
    const retryable = !res || res.status === 429 || res.status === 503;
    const wait = Math.max(backoff[attempt] ?? Infinity, Number(res?.headers.get('retry-after') ?? 0) * 1000);
    if (!retryable || attempt >= 3 || Date.now() - started + wait > cfg.retryBudgetMs) {
      Object.assign(state.relay, { crmReachable: false, lastForwardFailedAt: now });
      return { ok: false, reason: 'unavailable' };
    }
    await sleep(wait);
  }
}

export { amsterdamDate };
