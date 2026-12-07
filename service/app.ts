/** The site service: one small process behind nginx at https://www.excalibur-bcr.nl/api/ (WEB-0002). */
import Fastify, { type FastifyInstance, type FastifyReply } from 'fastify';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { sha256Hex, type Config } from './config.ts';
import { forwardLead, mapForm, SpamGuard } from './leads.ts';
import { amsterdamDate, State } from './state.ts';

export interface AppDeps {
  state?: State;
  fetchImpl?: typeof fetch;
  spam?: SpamGuard;
  /** Clock for the door's rate window (tests). */
  now?: () => number;
}

export function buildApp(cfg: Config, deps: AppDeps = {}): { app: FastifyInstance; state: State } {
  const state = deps.state ?? new State();
  const spam = deps.spam ?? new SpamGuard();
  // No request logging of bodies: form contents never reach a log (crm-lead-intake, site service point 4).
  const app = Fastify({ logger: false, bodyLimit: 16 * 1024, trustProxy: '127.0.0.1' });

  for (const kind of ['quote', 'freelancer'] as const) {
    app.post(`/api/forms/${kind}`, async (req, reply) => {
      const raw = (req.body ?? {}) as Record<string, unknown>;
      const { body, errors } = mapForm(kind, raw);
      const day = amsterdamDate();
      state.count(day, body.kind, body.lang, 'submitted');
      if (spam.isSpam(req.ip, raw)) {
        state.count(day, body.kind, body.lang, 'rejectedAsSpam');
        return reply.code(200).send({ ok: true }); // same answer as a real one (bots learn nothing)
      }
      if (errors.length) {
        state.count(day, body.kind, body.lang, 'rejectedInvalid');
        return reply.code(400).send({ error: { code: 'invalid', fields: errors } });
      }
      const r = await forwardLead(cfg, state, body, deps.fetchImpl);
      if (r.ok) {
        state.count(day, body.kind, body.lang, 'forwarded');
        return reply.code(200).send({ ok: true });
      }
      if (r.reason === 'invalid') {
        state.count(day, body.kind, body.lang, 'rejectedInvalid');
        return reply.code(400).send({ error: { code: 'invalid', fields: r.fields } });
      }
      if (r.reason === 'tooLarge') return reply.code(413).send({ error: { code: 'tooLarge' } });
      state.count(day, body.kind, body.lang, 'failedCrmDown');
      return reply.code(503).send({ error: { code: 'unavailable' } });
    });
  }

  // jarvis-read-doors §C: GET only, bearer token WEB_TOKEN_JARVIS, C5 errors with X-Request-Id,
  // 60 requests a minute, no cookies and nothing personal (only counts, states and times).
  const MESSAGES: Record<string, string> = {
    unauthenticated: 'Token missing or not valid.',
    methodNotAllowed: 'This door is read-only.',
    invalid: 'Query fails validation.',
    notFound: 'No such path on this door.',
    rateLimited: 'Over 60 requests a minute.',
  };
  const fail = (
    reply: FastifyReply,
    id: string,
    status: number,
    code: string,
    fields?: { field: string; code: string }[],
  ) =>
    reply
      .code(status)
      .send({ error: { code, message: MESSAGES[code], requestId: id, ...(fields ? { fields } : {}) } });
  // C2: compare SHA-256 hashes (fixed length, constant time); the raw token is never kept.
  const authed = (h?: string) => {
    if (!h?.startsWith('Bearer ') || h.length === 7) return false;
    const got = Buffer.from(sha256Hex(h.slice(7)), 'hex');
    let ok = false;
    for (const want of cfg.jarvisTokenHashes) {
      const w = Buffer.from(want, 'hex');
      if (w.length === got.length && timingSafeEqual(w, got)) ok = true;
    }
    return ok;
  };
  const window = { start: 0, count: 0 };
  const now = deps.now ?? Date.now;
  /** Calendar date check (2026-02-30 is not a date). */
  const isDate = (v: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  };

  type Query = Record<string, string | string[] | undefined>;
  const door = (path: string, params: string[], handler: (q: Query) => unknown) => {
    app.route({
      method: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      url: `/api/v1/jarvis${path}`,
      handler: async (req, reply) => {
        const id = randomUUID();
        void reply.header('x-request-id', id).header('cache-control', 'no-store');
        if (!authed(req.headers.authorization)) return fail(reply, id, 401, 'unauthenticated');
        if (req.method !== 'GET' && req.method !== 'HEAD') return fail(reply, id, 405, 'methodNotAllowed');
        const t = now();
        if (t - window.start >= 60_000) Object.assign(window, { start: t, count: 0 });
        if (++window.count > 60) {
          void reply.header(
            'retry-after',
            String(Math.max(1, Math.ceil((window.start + 60_000 - t) / 1000))),
          );
          return fail(reply, id, 429, 'rateLimited');
        }
        const q = req.query as Query;
        const unknown = Object.keys(q).filter((k) => !params.includes(k));
        if (unknown.length)
          return fail(
            reply,
            id,
            400,
            'invalid',
            unknown.map((field) => ({ field, code: 'unknown' })),
          );
        const r = handler(q);
        if (r instanceof Array) return fail(reply, id, 400, 'invalid', r);
        return r;
      },
    });
  };
  door('/health', [], () => ({
    status: state.health(),
    buildVersion: cfg.buildVersion,
    builtAt: cfg.builtAt,
    placeholdersInBuild: cfg.placeholdersInBuild,
    showcaseFeed: state.sync,
    leadRelay: {
      crmReachable: state.relay.crmReachable && !state.relay.authProblem,
      ...(state.relay.lastForwardOkAt ? { lastForwardOkAt: state.relay.lastForwardOkAt } : {}),
      ...(state.relay.lastForwardFailedAt ? { lastForwardFailedAt: state.relay.lastForwardFailedAt } : {}),
    },
  }));
  door('/showcases', [], () => ({ items: [...state.showcases.values()] }));
  door('/forms/stats', ['date'], (q) => {
    const date = q.date ?? amsterdamDate();
    if (typeof date !== 'string' || !isDate(date)) return [{ field: 'date', code: 'invalidFormat' }];
    return { date, items: state.statsFor(date) };
  });
  // Any other path on the door: C5 404 (after the token check, so the door does not reveal its paths).
  app.route({
    method: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    url: '/api/v1/jarvis/*',
    handler: async (req, reply) => {
      const id = randomUUID();
      void reply.header('x-request-id', id).header('cache-control', 'no-store');
      if (!authed(req.headers.authorization)) return fail(reply, id, 401, 'unauthenticated');
      return fail(reply, id, 404, 'notFound');
    },
  });

  return { app, state };
}
