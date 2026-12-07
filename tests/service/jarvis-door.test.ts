import { describe, expect, it } from 'vitest';
import { buildApp } from '../../service/app.ts';
import { configProblems, loadConfig, sha256Hex } from '../../service/config.ts';
import { cfgFor } from './helpers.ts';

const auth = { authorization: 'Bearer jarvis-token' };

describe('jarvis-read-doors v1 §C, website door', () => {
  it('JR-01 any write method is 405 and changes nothing', async () => {
    const { app } = buildApp(cfgFor());
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      expect((await app.inject({ method, url: '/api/v1/jarvis/health', headers: auth })).statusCode).toBe(
        405,
      );
    }
  });
  it('JR-02 a wrong or missing token is 401', async () => {
    const { app } = buildApp(cfgFor());
    expect((await app.inject({ method: 'GET', url: '/api/v1/jarvis/health' })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: 'GET',
          url: '/api/v1/jarvis/health',
          headers: { authorization: 'Bearer crm-token' },
        })
      ).statusCode,
    ).toBe(401);
  });
  it('C1 health has the contract fields; JR-09 reports placeholders in the build', async () => {
    const { app } = buildApp(cfgFor({ PLACEHOLDERS_IN_BUILD: '9', BUILD_VERSION: 'abc123' }));
    const h = (await app.inject({ method: 'GET', url: '/api/v1/jarvis/health', headers: auth })).json();
    expect(Object.keys(h).sort()).toEqual([
      'buildVersion',
      'builtAt',
      'leadRelay',
      'placeholdersInBuild',
      'showcaseFeed',
      'status',
    ]);
    expect(h.placeholdersInBuild).toBe(9);
    expect(h.status).toBe('ok');
  });
  it('C3 form stats per kind and language; no visitor data', async () => {
    const { app } = buildApp(cfgFor());
    await app.inject({
      method: 'POST',
      url: '/api/forms/quote',
      payload: { name: 'A', email: 'bad', lang: 'pl', openMs: 5000 },
    });
    const s = (await app.inject({ method: 'GET', url: '/api/v1/jarvis/forms/stats', headers: auth })).json();
    expect(s.items).toEqual([
      {
        kind: 'quote',
        lang: 'pl',
        submitted: 1,
        forwarded: 0,
        rejectedAsSpam: 0,
        rejectedInvalid: 1,
        failedCrmDown: 0,
      },
    ]);
    expect(JSON.stringify(s)).not.toMatch(/@|"A"/);
  });

  it('C5 errors carry code, message and requestId; every answer has X-Request-Id and no cookie', async () => {
    const { app } = buildApp(cfgFor());
    const ok = await app.inject({ method: 'GET', url: '/api/v1/jarvis/showcases', headers: auth });
    expect(ok.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(ok.headers['cache-control']).toBe('no-store');
    expect(ok.headers['set-cookie']).toBeUndefined();
    const bad = await app.inject({ method: 'GET', url: '/api/v1/jarvis/health' });
    expect(bad.json()).toEqual({
      error: { code: 'unauthenticated', message: expect.any(String), requestId: bad.headers['x-request-id'] },
    });
    const put = await app.inject({ method: 'PUT', url: '/api/v1/jarvis/showcases', headers: auth });
    expect(put.statusCode).toBe(405);
    expect(put.json().error.code).toBe('methodNotAllowed');
  });

  it('400 invalid for an unknown filter or a date that is not a calendar date', async () => {
    const { app } = buildApp(cfgFor());
    const get = (url: string) => app.inject({ method: 'GET', url, headers: auth });
    const unknown = await get('/api/v1/jarvis/showcases?updatedSince=2027-01-01T00:00:00Z');
    expect(unknown.statusCode).toBe(400);
    expect(unknown.json().error.fields).toEqual([{ field: 'updatedSince', code: 'unknown' }]);
    for (const d of ['2027-02-30', '2026-13-01', '7-3-2027', 'today']) {
      const r = await get(`/api/v1/jarvis/forms/stats?date=${d}`);
      expect(r.statusCode).toBe(400);
      expect(r.json().error).toMatchObject({
        code: 'invalid',
        fields: [{ field: 'date', code: 'invalidFormat' }],
      });
    }
    const ok = await get('/api/v1/jarvis/forms/stats?date=2027-03-08');
    expect(ok.json()).toEqual({ date: '2027-03-08', items: [] });
  });

  it('an unknown path is 404 with a token and 401 without', async () => {
    const { app } = buildApp(cfgFor());
    expect(
      (await app.inject({ method: 'GET', url: '/api/v1/jarvis/leads', headers: auth })).json().error.code,
    ).toBe('notFound');
    expect((await app.inject({ method: 'GET', url: '/api/v1/jarvis/leads' })).statusCode).toBe(401);
  });

  it('rule 5: 60 requests a minute, then 429 with Retry-After', async () => {
    let t = 1_000_000;
    const { app } = buildApp(cfgFor(), { now: () => t });
    for (let i = 0; i < 60; i++)
      expect(
        (await app.inject({ method: 'GET', url: '/api/v1/jarvis/health', headers: auth })).statusCode,
      ).toBe(200);
    const over = await app.inject({ method: 'GET', url: '/api/v1/jarvis/health', headers: auth });
    expect(over.statusCode).toBe(429);
    expect(over.json().error.code).toBe('rateLimited');
    expect(Number(over.headers['retry-after'])).toBeGreaterThanOrEqual(1);
    t += 60_000;
    expect(
      (await app.inject({ method: 'GET', url: '/api/v1/jarvis/health', headers: auth })).statusCode,
    ).toBe(200);
  });

  it('JR-04 no personal data on any path after real form traffic', async () => {
    const f = async () =>
      new Response(
        JSON.stringify({
          leadId: '0193b6a8-000b-7000-8000-000000000001',
          receivedAt: '2027-03-08T10:15:02Z',
        }),
        {
          status: 201,
        },
      );
    const { app } = buildApp(cfgFor(), { fetchImpl: f as typeof fetch });
    await app.inject({
      method: 'POST',
      url: '/api/forms/freelancer',
      payload: {
        name: 'Jan de Vries',
        email: 'jan@example.nl',
        phone: '+31 6 1234 5678',
        message: 'NL91ABNA0417164300 KvK 12345678',
        lang: 'nl',
        openMs: 5000,
      },
    });
    for (const path of ['health', 'showcases', 'forms/stats']) {
      const body = (await app.inject({ method: 'GET', url: `/api/v1/jarvis/${path}`, headers: auth })).body;
      expect(body).not.toMatch(/Jan|example\.nl|@|\+31|NL\d{2}[A-Z]{4}|12345678/);
    }
  });

  it('C2 keeps only SHA-256 hashes; accepts current and next token during rotation', async () => {
    const cfg = cfgFor({
      WEB_TOKEN_JARVIS: '',
      WEB_TOKEN_JARVIS_SHA256: `${sha256Hex('current')},${sha256Hex('next')}`,
    });
    expect(JSON.stringify(cfg)).not.toMatch(/"current"|"next"/);
    const { app } = buildApp(cfg);
    const get = (t: string) =>
      app.inject({ method: 'GET', url: '/api/v1/jarvis/health', headers: { authorization: `Bearer ${t}` } });
    expect((await get('current')).statusCode).toBe(200);
    expect((await get('next')).statusCode).toBe(200);
    expect((await get(sha256Hex('current'))).statusCode).toBe(401);
    const plain = loadConfig({ WEB_TOKEN_JARVIS: 'jarvis-token' });
    expect(plain.jarvisTokenHashes).toEqual([sha256Hex('jarvis-token')]);
    expect(JSON.stringify(plain)).not.toContain('"jarvis-token"');
  });

  it('C1 buildVersion is never empty; start-up refuses bad BUILT_AT, placeholder count or token hash', () => {
    const base = { CRM_TOKEN_WEBSITE: 'x', WEB_TOKEN_JARVIS: 'y' };
    expect(loadConfig({ ...base, BUILD_VERSION: '' }).buildVersion).toBe('dev');
    expect(loadConfig(base).builtAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    expect(
      configProblems(loadConfig({ ...base, BUILT_AT: '2027-01-15T10:00:00Z', BUILD_VERSION: 'a1b2c3d' })),
    ).toEqual([]);
    expect(configProblems(loadConfig({ ...base, BUILT_AT: 'yesterday' })).join()).toMatch(/BUILT_AT/);
    expect(configProblems(loadConfig({ ...base, BUILT_AT: '2027-01-15 10:00' })).join()).toMatch(/BUILT_AT/);
    expect(configProblems(loadConfig({ ...base, PLACEHOLDERS_IN_BUILD: 'many' })).join()).toMatch(
      /PLACEHOLDERS/,
    );
    expect(configProblems(loadConfig({ ...base, PLACEHOLDERS_IN_BUILD: '-1' })).join()).toMatch(
      /PLACEHOLDERS/,
    );
    expect(
      configProblems(loadConfig({ CRM_TOKEN_WEBSITE: 'x', WEB_TOKEN_JARVIS_SHA256: 'abc' })).join(),
    ).toMatch(/64 hex/);
    expect(configProblems(loadConfig({ CRM_TOKEN_WEBSITE: 'x' })).join()).toMatch(/WEB_TOKEN_JARVIS/);
  });

  it('C1 lastOkSyncAt stays while syncs fail; lastSyncAt is the last attempt', async () => {
    const { app, state } = buildApp(cfgFor());
    const feed = async () =>
      (await app.inject({ method: 'GET', url: '/api/v1/jarvis/health', headers: auth })).json().showcaseFeed;
    expect(await feed()).toEqual({});
    state.syncOk('2027-03-08T10:00:00Z', 'ok');
    state.syncFailed('2027-03-08T10:15:00Z', 'unavailable');
    state.syncFailed('2027-03-08T10:30:00Z', 'unavailable');
    expect(await feed()).toEqual({
      lastSyncAt: '2027-03-08T10:30:00Z',
      lastOkSyncAt: '2027-03-08T10:00:00Z',
      lastSyncStatus: 'failed',
      lastErrorCode: 'unavailable',
    });
    state.syncOk('2027-03-08T10:45:00Z', 'notModified');
    expect((await feed()).lastOkSyncAt).toBe('2027-03-08T10:45:00Z');
  });
});
