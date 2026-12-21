import type { ShellStatusBar } from '@skkuverse/miniapp/protocol';
import type { Logo } from '@skkuverse/shared';
import { faviconUrl } from './favicon.rules';

export interface MiniAppScreenPill {
  kind: 'app' | 'site';
  name: string;
  logo: Logo | null;
  faviconUri: string | null;
}

export interface ToMiniAppScreenPillInputs {
  currentUrl: string;
  ownOrigins: readonly string[];
  name: string;
  logo: Logo | null;
  pageTitle: string;
}

function parse(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export function toMiniAppScreenPill(inputs: ToMiniAppScreenPillInputs): MiniAppScreenPill {
  const { currentUrl, ownOrigins, name, logo, pageTitle } = inputs;
  const url = parse(currentUrl);
  if (url && ownOrigins.includes(url.origin)) {
    return { kind: 'app', name: name || pageTitle, logo, faviconUri: faviconUrl(currentUrl) };
  }
  return { kind: 'site', name: url?.host ?? '', logo: null, faviconUri: null };
}

export type PillLabelTone = 'neutral' | 'staticWhite';

export function pillLabelTone(statusBar: ShellStatusBar, glass: boolean): PillLabelTone {
  return glass && statusBar === 'light' ? 'staticWhite' : 'neutral';
}
