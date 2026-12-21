import {
  parseMessage,
  type HapticStyle,
  type HostMessage,
  type MiniappNotifyMethod,
  type PageMessage,
  type ShellPatch,
} from '@skkuverse/miniapp/protocol';

export interface MiniAppEffects {
  haptic(style: HapticStyle): void;
  openLink(target: { url: string; appUrl?: string }): void;
  performAction(actionType: 'map' | 'miniapp', actionValue: string): void;
  share(target: { url: string; text?: string }): void;
  track(event: string, params?: Record<string, unknown>): void;
  ready(): void;
  setShell(patch: ShellPatch): void;
  deliver(origin: string, message: HostMessage): void;
}

export interface PageEvent {
  data: unknown;
  url: string | undefined;
}

export type DispatchOutcome = 'dropped' | 'denied' | 'unsupported' | 'handled';

export function pageOrigin(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const { origin } = new URL(url);
    return origin === 'null' ? null : origin;
  } catch {
    return null;
  }
}

type MiniappNotification = Extract<PageMessage, { method: MiniappNotifyMethod }>;

function isGranted(msg: PageMessage, granted: readonly MiniappNotifyMethod[]): msg is MiniappNotification {
  return granted.some((method) => method === msg.method);
}

export function dispatchMiniAppMessage(
  event: PageEvent,
  granted: readonly MiniappNotifyMethod[],
  effects: MiniAppEffects,
): DispatchOutcome {
  const msg = parseMessage(event.data);
  if (!msg) return 'dropped';

  if (msg.id !== undefined) {
    const origin = pageOrigin(event.url);
    const code = granted.length === 0 ? 'denied' : 'unsupported';
    if (origin) {
      effects.deliver(origin, {
        id: msg.id,
        ok: false,
        error: {
          code,
          message:
            code === 'denied'
              ? 'This page is not granted the skkuverse bridge.'
              : `Unknown method: ${msg.method}`,
        },
      });
    }
    return code;
  }

  if (!isGranted(msg, granted)) return 'dropped';

  switch (msg.method) {
    case 'haptic.impact':
      effects.haptic(msg.params.style);
      return 'handled';
    case 'link.open':
      effects.openLink(msg.params);
      return 'handled';
    case 'map.openPlace':
      effects.performAction('map', msg.params.place);
      return 'handled';
    case 'miniapp.open':
      effects.performAction('miniapp', msg.params.target);
      return 'handled';
    case 'share.open':
      effects.share(msg.params);
      return 'handled';
    case 'analytics.track':
      effects.track(msg.params.event, msg.params.params);
      return 'handled';
    case 'app.ready':
      effects.ready();
      return 'handled';
    case 'shell.set':
      effects.setShell(msg.params);
      return 'handled';
  }
}
