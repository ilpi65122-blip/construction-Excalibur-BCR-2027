import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../../service/app.ts';
import { mapForm, SpamGuard } from '../../service/leads.ts';
import { cfgFor, fakeFetch, json } from './helpers.ts';

const form = {
  name: ' Jan de Vries ',
  email: 'Jan@Example.nl',
  phone: '+31 6 1234 5678',
  message: 'Ceilings, Utrecht',
  lang: 'nl',
  website: '',
  openMs: 5000,
};
const ok = () =>
  json(201, { leadId: '0193b6a8-000b-7000-8000-000000000001', receivedAt: '2027-03-08T10:15:02Z' });

describe('crm-lead-intake v1, website side', () => {
  it('LI-01/LI-03 maps the form to exactly the contract fields; kind from the endpoint', async () => {
    const f = fakeFetch([ok()]);
    const { app } = buildApp(cfgFor(), { fetchImpl: f.impl });
    const r = await app.inject({
      method: 'POST',
      url: '/api/forms/freelancer',
      payload: { ...form, kind: 'quote', status: 'x', source: 'y' },
    });
    expect(r.statusCode).toBe(200);
    const sent = JSON.parse(String(f.calls[0].init!.body));
    expect(sent).toEqual({
      kind: 'freelancerApplication',
      name: 'Jan de Vries',
      email: 'jan@example.nl',
      phone: '+31 6 1234 5678',
      message: 'Ceilings, Utrecht',
      lang: 'nl',
    });
    expect(f.calls[0].url).toBe('https://crm.test/api/v1/leads');
    const h = f.calls[0].init!.headers as Record<string, string>;
    expect(h.Authorization).toBe('Bearer crm-token');
    expect(h['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('LI-02 refuses fields over their limits, a bad e-mail, letters in the phone', () => {
    const { errors } = mapForm('quote', {
      name: 'x'.repeat(121),
      email: 'a@b',
      phone: '06-abc',
      companyName: 'c'.repeat(161),
      message: 'm'.repeat(2001),
    });
    expect(errors.map((e) => e.field).sort()).toEqual(['companyName', 'email', 'message', 'name', 'phone']);
  });

  it('LI-02 counts characters like the CRM: 2,000 emoji or Polish letters fit', () => {
    const { body, errors } = mapForm('quote', {
      name: 'Łukasz Żółć',
      email: 'l@example.pl',
      message: '👷'.repeat(2000),
      lang: 'pl',
    });
    expect(errors).toEqual([]);
    expect([...body.message!].length).toBe(2000);
    expect(mapForm('quote', { name: 'A', email: 'a@b.co', message: '👷'.repeat(2001) }).errors).toEqual([
      { field: 'message', code: 'tooLong' },
    ]);
  });

  it('turns a pasted tab into a space instead of refusing the message (contract: no control characters)', () => {
    const { body, errors } = mapForm('quote', {
      name: 'Jan',
      email: 'jan@example.nl',
      message: 'Floor 1\t300 m2\nFloor 2\t250 m2',
    });
    expect(errors).toEqual([]);
    expect(body.message).toBe('Floor 1 300 m2\nFloor 2 250 m2');
  });

  it('LI-02 an invalid form is answered 400 with field codes and not forwarded', async () => {
    const f = fakeFetch([ok()]);
    const { app } = buildApp(cfgFor(), { fetchImpl: f.impl });
    const r = await app.inject({
      method: 'POST',
      url: '/api/forms/quote',
      payload: { ...form, email: 'nope' },
    });
    expect(r.statusCode).toBe(400);
    expect(r.json().error.fields).toEqual([{ field: 'email', code: 'invalid' }]);
    expect(f.calls).toHaveLength(0);
  });

  it('LI-04/LI-10 retries 503 and 429 with the same Idempotency-Key', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 50 });
    const f = fakeFetch([
      json(503, { error: { code: 'unavailable' } }),
      json(429, { error: { code: 'rateLimited' } }, { 'Retry-After': '1' }),
      ok(),
    ]);
    const { app } = buildApp(cfgFor(), { fetchImpl: f.impl });
    const p = app.inject({ method: 'POST', url: '/api/forms/quote', payload: form });
    await vi.advanceTimersByTimeAsync(6000);
    const r = await p;
    vi.useRealTimers();
    expect(r.statusCode).toBe(200);
    const keys = f.calls.map((c) => (c.init!.headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toHaveLength(3);
    expect(new Set(keys).size).toBe(1);
  });

  it('LI-05 a refused token gives the fallback and marks health degraded', async () => {
    const f = fakeFetch([json(403, { error: { code: 'forbidden' } })]);
    const { app, state } = buildApp(cfgFor(), { fetchImpl: f.impl });
    const r = await app.inject({ method: 'POST', url: '/api/forms/quote', payload: form });
    expect(r.statusCode).toBe(503);
    expect(state.health()).toBe('degraded');
    expect(f.calls).toHaveLength(1);
  });

  it('LI-06 CRM down: retries within 10 s, then the fallback; nothing written to disk', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 50 });
    const cfg = cfgFor();
    const f = fakeFetch([new TypeError('fetch failed')]);
    const { app, state } = buildApp(cfg, { fetchImpl: f.impl });
    const started = Date.now();
    const p = app.inject({ method: 'POST', url: '/api/forms/quote', payload: form });
    await vi.advanceTimersByTimeAsync(11000);
    const r = await p;
    vi.useRealTimers();
    expect(r.statusCode).toBe(503);
    expect(Date.now() - started).toBeLessThanOrEqual(11000);
    expect(f.calls.length).toBeGreaterThan(1);
    expect(state.relay.crmReachable).toBe(false);
    expect(existsSync(cfg.contentDir)).toBe(false);
    expect(
      state.statsFor(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date()))[0]
        .failedCrmDown,
    ).toBe(1);
  });

  it('LI-07 honeypot, too fast and the 6th in an hour: thank-you answer, not forwarded, counted', async () => {
    const f = fakeFetch([ok()]);
    let t = 0;
    const { app, state } = buildApp(cfgFor(), { fetchImpl: f.impl, spam: new SpamGuard(() => t) });
    expect(
      (
        await app.inject({
          method: 'POST',
          url: '/api/forms/quote',
          payload: { ...form, website: 'http://spam' },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (await app.inject({ method: 'POST', url: '/api/forms/quote', payload: { ...form, openMs: 1000 } }))
        .statusCode,
    ).toBe(200);
    expect(f.calls).toHaveLength(0);
    for (let i = 0; i < 5; i++) {
      t += 1000;
      await app.inject({ method: 'POST', url: '/api/forms/quote', payload: form });
    }
    expect(f.calls).toHaveLength(3); // 2 spam hits already counted for this IP → 3 forwarded, then blocked
    const stats = state.statsFor(
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date()),
    );
    expect(stats[0].rejectedAsSpam).toBe(4);
  });

  it('LI-08 ignores unknown answer fields', async () => {
    const f = fakeFetch([json(201, { leadId: 'x', receivedAt: 'y', extra: true })]);
    const { app } = buildApp(cfgFor(), { fetchImpl: f.impl });
    expect((await app.inject({ method: 'POST', url: '/api/forms/quote', payload: form })).statusCode).toBe(
      200,
    );
  });
});
