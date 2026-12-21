import { NOTIFY_METHODS, parseMessage, type MiniappNotifyMethod } from '@skkuverse/miniapp/protocol';
import type { DispatchOutcome } from './bridge.rules';

type AppReadyCalled = 'ready';
type LoadedWithoutAppReady = 'load_end';
type WebViewFailed = 'error' | 'http_error' | 'terminated';
type ClosedBeforeLoad = 'abandoned';

export type MiniAppLoadOutcome = AppReadyCalled | LoadedWithoutAppReady | WebViewFailed | ClosedBeforeLoad;

export type MiniAppLoadParams = {
  miniapp_id: string;
  outcome: MiniAppLoadOutcome;
  ms: number;
  status?: number;
};

type MethodParam<M extends string> = M extends `${infer Namespace}.${infer Verb}` ? `m_${Namespace}_${Verb}` : `m_${M}`;

export type MiniAppBridgeParams = { miniapp_id: string; calls: number; rejected: number } & {
  [M in MiniappNotifyMethod as MethodParam<M>]?: number;
};

export function bridgeMethodOf(data: unknown): string | null {
  return parseMessage(data)?.method ?? null;
}

const isMiniAppMethod = (method: string | null): method is MiniappNotifyMethod =>
  NOTIFY_METHODS.some((m) => m === method);

const methodParam = <M extends MiniappNotifyMethod>(method: M) => `m_${method.replace('.', '_')}` as MethodParam<M>;

export class MiniAppSession {
  private readonly miniAppId: string;
  private readonly openedAt: number;
  private loadEndMs: number | null = null;
  private settled = false;
  private calls = 0;
  private rejected = 0;
  private readonly handled = new Map<MiniappNotifyMethod, number>();

  constructor(miniAppId: string, now: number) {
    this.miniAppId = miniAppId;
    this.openedAt = now;
  }

  load(outcome: Exclude<MiniAppLoadOutcome, ClosedBeforeLoad>, now: number, status?: number): MiniAppLoadParams | null {
    if (this.settled) return null;
    if (outcome === 'load_end') {
      this.loadEndMs ??= now - this.openedAt;
      return null;
    }
    this.settled = true;
    return { miniapp_id: this.miniAppId, outcome, ms: now - this.openedAt, status };
  }

  bridge(method: string | null, outcome: DispatchOutcome): void {
    this.calls++;
    if (outcome !== 'handled' || !isMiniAppMethod(method)) {
      this.rejected++;
      return;
    }
    this.handled.set(method, (this.handled.get(method) ?? 0) + 1);
  }

  close(now: number): { load: MiniAppLoadParams | null; bridge: MiniAppBridgeParams | null } {
    let load: MiniAppLoadParams | null = null;
    if (!this.settled) {
      this.settled = true;
      load =
        this.loadEndMs === null
          ? { miniapp_id: this.miniAppId, outcome: 'abandoned', ms: now - this.openedAt }
          : { miniapp_id: this.miniAppId, outcome: 'load_end', ms: this.loadEndMs };
    }
    let bridge: MiniAppBridgeParams | null = null;
    if (this.calls > 0) {
      bridge = { miniapp_id: this.miniAppId, calls: this.calls, rejected: this.rejected };
      for (const [method, n] of this.handled) bridge[methodParam(method)] = n;
    }
    return { load, bridge };
  }
}
