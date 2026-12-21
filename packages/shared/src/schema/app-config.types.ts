export interface PlatformConfig {
  minVersion: string;
  updateUrl: string | null;
  /** Below this OS the store has no build satisfying `minVersion`, so the force-update gate lets the device in. */
  minOsVersion: string | null;
}

export interface WebviewConfig {
  /** Bare origins, compared against `new URL(pageUrl).origin`. */
  bridgeOrigins: string[];
}

export interface WebConfig {
  origin: string | null;
}

export interface MiniAppsConfig {
  /** A URL on one of these opens in its mini app's shell, since in /webview the page's SDK finds no bridge. */
  origins: Readonly<Record<string, string>>;
}

export interface GamesConfig {
  /** A trust list of its own, never in `bridgeOrigins` or `miniapps.origins`; empty means no hosted game. */
  origins: Readonly<Record<string, string>>;
}

export interface AppConfig {
  ios: PlatformConfig;
  android: PlatformConfig;
  webview: WebviewConfig;
  web: WebConfig;
  miniapps: MiniAppsConfig;
  games: GamesConfig;
}
