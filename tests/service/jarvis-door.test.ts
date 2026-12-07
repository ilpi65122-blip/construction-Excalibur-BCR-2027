import { describe, expect, it } from 'vitest';
import { buildApp } from '../../service/app.ts';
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
});
