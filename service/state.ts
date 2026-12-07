/** In-memory health and counters for the JARVIS door (C1, C3). Nothing about a visitor is kept. */
export type FormKind = 'quote' | 'freelancerApplication';
export type Lang = 'en' | 'nl' | 'pl';
type Counter = 'submitted' | 'forwarded' | 'rejectedAsSpam' | 'rejectedInvalid' | 'failedCrmDown';

export interface SyncState {
  lastSyncAt?: string;
  /** Last sync that ended ok or notModified; stays put while syncs fail (jarvis-read-doors C1, HUB-0013). */
  lastOkSyncAt?: string;
  lastSyncStatus?: 'ok' | 'failed' | 'notModified';
  lastErrorCode?: string;
}
export interface RelayState {
  crmReachable: boolean;
  lastForwardOkAt?: string;
  lastForwardFailedAt?: string;
  authProblem: boolean;
}
export interface ShowcaseState {
  showcaseId: string;
  state: 'live' | 'pendingSync' | 'removed';
  liveSince?: string;
  sourceUpdatedAt?: string;
  imagesOk: boolean;
}

export class State {
  sync: SyncState = {};

  /** Record one sync attempt; `lastOkSyncAt` survives failed attempts. */
  syncOk(at: string, status: 'ok' | 'notModified') {
    this.sync = { lastSyncAt: at, lastOkSyncAt: at, lastSyncStatus: status };
  }
  syncFailed(at: string, code: string) {
    this.sync = {
      lastSyncAt: at,
      ...(this.sync.lastOkSyncAt ? { lastOkSyncAt: this.sync.lastOkSyncAt } : {}),
      lastSyncStatus: 'failed',
      lastErrorCode: code,
    };
  }
  relay: RelayState = { crmReachable: true, authProblem: false };
  showcases = new Map<string, ShowcaseState>();
  private stats = new Map<string, Record<Counter, number>>();

  count(date: string, kind: FormKind, lang: Lang, what: Counter) {
    const key = `${date}|${kind}|${lang}`;
    const row = this.stats.get(key) ?? {
      submitted: 0,
      forwarded: 0,
      rejectedAsSpam: 0,
      rejectedInvalid: 0,
      failedCrmDown: 0,
    };
    row[what]++;
    this.stats.set(key, row);
  }

  statsFor(date: string) {
    return [...this.stats.entries()]
      .filter(([k]) => k.startsWith(`${date}|`))
      .map(([k, v]) => {
        const [, kind, lang] = k.split('|');
        return { kind, lang, ...v };
      });
  }

  health(): 'ok' | 'degraded' | 'down' {
    if (this.relay.authProblem || !this.relay.crmReachable || this.sync.lastSyncStatus === 'failed')
      return 'degraded';
    return 'ok';
  }
}

/** Contracts C3 datetime: UTC, whole seconds, Z. */
export const isoNow = (d = new Date()) => `${d.toISOString().slice(0, 19)}Z`;

/** Europe/Amsterdam calendar date (contracts C3). */
export const amsterdamDate = (d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(d);
