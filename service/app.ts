/** The site service: one small process behind nginx at https://www.excalibur-bcr.nl/api/ (WEB-0002). */
import Fastify, { type FastifyInstance } from 'fastify';
import { timingSafeEqual } from 'node:crypto';
import type { Config } from './config.ts';
import { forwardLead, mapForm, SpamGuard } from './leads.ts';
import { amsterdamDate, State } from './state.ts';

export interface AppDeps {
  state?: State;
  fetchImpl?: typeof fetch;
  spam?: SpamGuard;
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

  // jarvis-read-doors §C: GET only, bearer token WEB_TOKEN_JARVIS.
  const authed = (h?: string) => {
    if (!cfg.jarvisToken || !h?.startsWith('Bearer ')) return false;
    const a = Buffer.from(h.slice(7));
    const b = Buffer.from(cfg.jarvisToken);
    return a.length === b.length && timingSafeEqual(a, b);
  };
  const door = (path: string, handler: (q: Record<string, string>) => unknown) => {
    app.route({
      method: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      url: `/api/v1/jarvis${path}`,
      handler: async (req, reply) => {
        if (!authed(req.headers.authorization))
          return reply.code(401).send({ error: { code: 'unauthenticated' } });
        if (req.method !== 'GET') return reply.code(405).send({ error: { code: 'methodNotAllowed' } });
        return handler(req.query as Record<string, string>);
      },
    });
  };
  door('/health', () => ({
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
  door('/showcases', () => ({ items: [...state.showcases.values()] }));
  door('/forms/stats', (q) => {
    const date = q.date ?? amsterdamDate();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: { code: 'invalid' } };
    return { date, items: state.statsFor(date) };
  });

  return { app, state };
}
