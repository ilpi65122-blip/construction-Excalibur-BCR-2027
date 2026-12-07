import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig } from '../../service/config.ts';

export const cfgFor = (over: Record<string, string> = {}) => {
  const d = mkdtempSync(join(tmpdir(), 'svc-'));
  return loadConfig({
    CRM_BASE: 'https://crm.test/api/v1',
    CRM_TOKEN_WEBSITE: 'crm-token',
    WEB_TOKEN_JARVIS: 'jarvis-token',
    SHOWCASE_CONTENT_DIR: join(d, 'content'),
    SHOWCASE_IMAGES_DIR: join(d, 'images'),
    RETRY_BUDGET_MS: '10000',
    SYNC_GAP_MS: '0',
    ...over,
  });
};

export const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(status === 304 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

/** A fake fetch that records calls and answers from a queue. */
export function fakeFetch(answers: (Response | Error | ((url: string) => Response))[]) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const impl = (async (url: string | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    const a = answers.length > 1 ? answers.shift()! : answers[0];
    if (a instanceof Error) throw a;
    return typeof a === 'function' ? a(String(url)) : a.clone();
  }) as typeof fetch;
  return { impl, calls };
}
