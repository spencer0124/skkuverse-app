import type { ShellConfig } from '@skkuverse/miniapp/protocol';
import type { Logo } from '@skkuverse/shared';

export interface MiniAppIndexEntry {
  id: string;
  name: string;
  shortName?: string;
  order: number;
  homeLogo: Logo | null;
  shellLogo: Logo | null;
  hidden?: boolean;
}

export interface MiniAppIndex {
  version: number;
  miniApps: MiniAppIndexEntry[];
}

export interface MiniAppLink {
  label?: string;
  url: string;
}

export interface MiniAppNoticeBanner {
  title: string;
  subtitle: string;
}

export type MiniAppShell = ShellConfig;

export interface MiniAppDetail {
  version: number;
  id: string;
  startUrl: string;
  verified: boolean;
  description?: string;
  relatedLinks: MiniAppLink[];
  noticeBanner?: MiniAppNoticeBanner;
  shell: MiniAppShell;
}

export interface MiniAppFeedEntry {
  id: string;
  title: string;
  body: string;
  sentAt: string;
  actionType?: string;
  actionValue?: string;
}
