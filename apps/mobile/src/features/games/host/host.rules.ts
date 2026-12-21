import type { GameHapticStyle, GameOver as PageGameOver, GamePhase, GameStats } from '@skkuverse/miniapp/protocol';
import type { UserProfile } from '@/features/profile/profile.rules';
import type { GameId } from '../games.constants';

export type GameOver = PageGameOver;

export type GamePageMessage =
  | { type: 'game:ready' }
  | { type: 'game:start' }
  | { type: 'game:phase'; phase: GamePhase }
  | { type: 'game:haptic'; style: GameHapticStyle }
  | ({ type: 'game:over' } & GameOver);

export interface ArmedRun {
  id: string;
  uid: string;
}

export type Offer = 'none' | 'open' | 'watching' | 'closed' | 'unavailable';

export type SubmitFailure = 'network' | 'rejected' | 'otherAccount';

export function isTransientCallError(e: unknown): boolean {
  const code = typeof e === 'object' && e !== null ? (e as { code?: unknown }).code : undefined;
  return code === 'unavailable' || code === 'deadline-exceeded' || code === 'internal';
}

export function submitValidator(over: GameOver): string | null {
  return over.validator ?? null;
}

export type SubmitSetback = 'notImproved' | Exclude<SubmitFailure, 'otherAccount'>;

export function submitSetbackOf(e: unknown): SubmitSetback {
  const code = typeof e === 'object' && e !== null ? (e as { code?: unknown }).code : undefined;
  if (code === 'failed-precondition') return 'notImproved';
  if (code === 'permission-denied' || code === 'invalid-argument') return 'rejected';
  return 'network';
}

export type Submission =
  | { status: 'idle' }
  | { status: 'submitting' }
  | { status: 'retrying' }
  | { status: 'submitted'; rank: number | null }
  | { status: 'notImproved' }
  | { status: 'failed'; reason: SubmitFailure };

export interface SessionState {
  phase: 'loading' | GamePhase;
  over: GameOver | null;
  run: ArmedRun | null;
  offer: Offer;
  submission: Submission;
}

export type SessionEvent =
  | { type: 'page'; message: GamePageMessage }
  | { type: 'runArmed'; run: ArmedRun }
  | { type: 'restart' }
  | { type: 'reviveStarted' }
  | { type: 'reviveFailed' }
  | { type: 'offerExpired' }
  | { type: 'offerUnavailable' }
  | { type: 'finalize' }
  | { type: 'submitStart'; runId: string }
  | { type: 'submitRetry'; runId: string }
  | { type: 'submitted'; runId: string; rank: number | null }
  | { type: 'notImproved'; runId: string }
  | { type: 'submitFailed'; runId: string; reason: SubmitFailure };

export function initialSession(): SessionState {
  return { phase: 'loading', over: null, run: null, offer: 'none', submission: { status: 'idle' } };
}

const close = (s: SessionState): SessionState =>
  s.offer === 'none' || s.offer === 'unavailable' ? s : { ...s, offer: 'closed' };

const hasCrashOnScreen = (s: SessionState): boolean => s.phase === 'crashed' && s.over !== null;

function readyPage(s: SessionState): SessionState {
  const pageReloadedUnderCrash = hasCrashOnScreen(s);
  return pageReloadedUnderCrash ? close(s) : { ...s, phase: 'ready' };
}

function crashFrom(s: SessionState, over: GameOver): SessionState {
  const repeatOfCrashOnScreen = hasCrashOnScreen(s);
  if (repeatOfCrashOnScreen) return s;
  return { ...s, phase: 'crashed', over, offer: over.revivesLeft > 0 ? 'open' : 'closed' };
}

function armRun(s: SessionState, run: ArmedRun): SessionState {
  const claimedOverToAnotherAccount = s.run?.id === run.id && s.run.uid !== run.uid;
  return claimedOverToAnotherAccount ? { ...s, run, submission: { status: 'idle' } } : { ...s, run };
}

function restartAtTitle(s: SessionState): SessionState {
  const phase = s.phase === 'crashed' ? 'ready' : s.phase;
  return { ...s, phase, over: null, run: null, offer: 'none', submission: { status: 'idle' } };
}

export function sessionReducer(s: SessionState, e: SessionEvent): SessionState {
  switch (e.type) {
    case 'page': {
      const m = e.message;
      switch (m.type) {
        case 'game:ready':
          return readyPage(s);
        case 'game:phase':
          return m.phase === 'running' ? { ...s, phase: m.phase, over: null, offer: 'none' } : { ...s, phase: m.phase };
        case 'game:over': {
          const { type: _type, ...over } = m;
          return crashFrom(s, over);
        }
        default:
          return s;
      }
    }
    case 'runArmed':
      return armRun(s, e.run);
    case 'restart':
      return restartAtTitle(s);
    case 'reviveStarted':
      return s.offer === 'open' ? { ...s, offer: 'watching' } : s;
    case 'reviveFailed':
      return s.offer === 'watching' ? { ...s, offer: 'closed' } : s;
    case 'offerExpired':
      return s.offer === 'open' ? { ...s, offer: 'closed' } : s;
    case 'offerUnavailable':
      return s.offer === 'open' ? { ...s, offer: 'unavailable' } : s;
    case 'finalize':
      return close(s);
    case 'submitStart':
      return s.run?.id === e.runId ? { ...s, submission: { status: 'submitting' } } : s;
    case 'submitRetry':
      return s.run?.id === e.runId && canRetrySubmit(s) ? { ...s, submission: { status: 'retrying' } } : s;
    case 'submitted':
      return s.run?.id === e.runId ? { ...s, submission: { status: 'submitted', rank: e.rank } } : s;
    case 'notImproved':
      return s.run?.id === e.runId ? { ...s, submission: { status: 'notImproved' } } : s;
    case 'submitFailed':
      return s.run?.id === e.runId ? { ...s, submission: { status: 'failed', reason: e.reason } } : s;
  }
}

export function canRetrySubmit(s: SessionState): boolean {
  return s.phase === 'crashed' && !!s.over && !!s.run && s.submission.status === 'failed' && s.submission.reason === 'network';
}

export function isSettled(s: SessionState): boolean {
  const { status } = s.submission;
  return status === 'submitted' || status === 'notImproved' || (status === 'failed' && !canRetrySubmit(s));
}

export function isStuckOnStep(s: SessionState, step: 'signIn' | 'setup' | null, stillNeeded: 'signIn' | 'setup' | null): boolean {
  return s.submission.status === 'idle' && step !== null && stillNeeded === step;
}

export type PageRun = 'idle' | 'live' | 'ended';

export const initialPageRun: PageRun = 'idle';

export function pageRunAfter(r: PageRun, m: GamePageMessage): PageRun {
  switch (m.type) {
    case 'game:ready':
      return 'idle';
    case 'game:start':
      return 'live';
    case 'game:phase':
      if (m.phase === 'running') return 'live';
      return m.phase === 'ready' ? 'idle' : r;
    case 'game:over':
      return r === 'live' ? 'ended' : r;
    default:
      return r;
  }
}

export function acceptsOver(r: PageRun): boolean {
  return r === 'live';
}

export function isFinal(s: SessionState): boolean {
  return s.phase === 'crashed' && s.over !== null && (s.offer === 'closed' || s.offer === 'unavailable');
}

export function canRevive(s: SessionState, adReady: boolean): boolean {
  return s.phase === 'crashed' && s.offer === 'open' && adReady;
}

export type SubmitDecision =
  | { kind: 'submit' }
  | { kind: 'noRun' }
  | { kind: 'notImproved' }
  | { kind: 'signIn' }
  | { kind: 'otherAccount' }
  | { kind: 'rejected' }
  | { kind: 'setup' };

export function decideSubmit(input: {
  uid: string | null;
  isAnonymous: boolean;
  emailPrefix: string | null;
  run: ArmedRun | null;
  profile: UserProfile | null;
  score: number;
  myBest: number | null;
  better(a: number, b: number): boolean;
  maxEntry: number;
}): SubmitDecision {
  if (!input.run) return { kind: 'noRun' };
  if (input.score > input.maxEntry) return { kind: 'rejected' };
  if (input.score <= 0) return { kind: 'notImproved' };
  if (!input.uid || input.isAnonymous) return { kind: 'signIn' };
  if (input.run.uid !== input.uid) return { kind: 'otherAccount' };
  if (input.myBest !== null && !input.better(input.score, input.myBest)) return { kind: 'notImproved' };
  if (!input.emailPrefix) return { kind: 'rejected' };
  if (!input.profile?.nickname) return { kind: 'setup' };
  return { kind: 'submit' };
}

export function isStalledOn(awaiting: 'signIn' | 'setup', decision: SubmitDecision): boolean {
  return decision.kind === awaiting;
}

export function buildEntry(input: {
  uid: string;
  runId: string;
  over: GameOver;
  profile: UserProfile;
  emailPrefix: string;
}) {
  return {
    uid: input.uid,
    runId: input.runId,
    score: input.over.score,
    revives: input.over.revives,
    nickname: input.profile.nickname!,
    emailPrefix: input.emailPrefix,
    campus: input.profile.campus,
  };
}

export type EntryFields = ReturnType<typeof buildEntry>;

export type GameEndParams = {
  game_id: GameId;
  play_id: string;
  score: number;
  ticks: number;
  revives: number;
  hit?: string;
  wall_ms: number;
  bg_ms: number;
} & { readonly [page: `s_${string}` | `t_${string}`]: number };

const snake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function prefixed(prefix: 's_' | 't_', figures: GameStats | undefined) {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(figures ?? {})) out[`${prefix}${snake(k)}`] = v;
  return out;
}

export function buildGameEndParams(input: {
  gameId: GameId;
  playId: string;
  over: GameOver;
  wallMs: number;
  bgMs: number;
}): GameEndParams {
  const { over } = input;
  return {
    ...prefixed('s_', over.stats),
    ...prefixed('t_', over.telemetry),
    game_id: input.gameId,
    play_id: input.playId,
    score: over.score,
    ticks: over.ticks,
    revives: over.revives,
    ...(over.hit !== null && { hit: over.hit }),
    wall_ms: Math.round(input.wallMs),
    bg_ms: Math.round(input.bgMs),
  };
}

export type SubmitOutcome = 'submitted' | 'not_improved' | 'failed_network' | 'failed_rejected' | 'failed_other_account';

export type GameSubmitParams = {
  game_id: GameId;
  play_id: string;
  outcome: SubmitOutcome;
  rank?: number;
};

export function submitOutcome(s: Submission): Pick<GameSubmitParams, 'outcome' | 'rank'> | null {
  switch (s.status) {
    case 'submitted':
      return s.rank === null ? { outcome: 'submitted' } : { outcome: 'submitted', rank: s.rank };
    case 'notImproved':
      return { outcome: 'not_improved' };
    case 'failed':
      return { outcome: s.reason === 'network' ? 'failed_network' : s.reason === 'rejected' ? 'failed_rejected' : 'failed_other_account' };
    default:
      return null;
  }
}

export type SubmitReport = Pick<GameSubmitParams, 'play_id' | 'outcome' | 'rank'>;

export interface SubmitLog {
  seen: Submission | null;
  held: { runId: string; report: SubmitReport } | null;
}

export const initialSubmitLog: SubmitLog = { seen: null, held: null };

export function trackSubmit(log: SubmitLog, s: SessionState, playId: string | null): { log: SubmitLog; reports: SubmitReport[] } {
  const reports: SubmitReport[] = [];
  let held = log.held;
  if (held && s.run?.id !== held.runId) {
    reports.push(held.report);
    held = null;
  }
  const outcome = s.submission === log.seen ? null : submitOutcome(s.submission);
  if (outcome && playId !== null) {
    const report = { play_id: playId, ...outcome };
    if (canRetrySubmit(s) && s.run) held = { runId: s.run.id, report };
    else {
      reports.push(report);
      held = null;
    }
  }
  return { log: { seen: s.submission, held }, reports };
}

export function flushSubmitLog(log: SubmitLog): SubmitReport[] {
  return log.held ? [log.held.report] : [];
}
