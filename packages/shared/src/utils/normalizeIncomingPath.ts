/** Expo Router's native-intent `path` may be a full URL or a bare pathname. */

const APP_SCHEME = 'skkuverse:';

const RELATIVE_BASE = 'skkuverse://app';

export interface IncomingLink {
  pathname: string;
  params: URLSearchParams;
}

function tryParseUrl(raw: string, base?: string): URL | null {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
}

export function parseIncomingLink(rawPath: string): IncomingLink {
  const absolute = tryParseUrl(rawPath);
  if (absolute) {
    const path =
      absolute.protocol === APP_SCHEME && absolute.hostname
        ? `/${absolute.hostname.toLowerCase()}${absolute.pathname}`
        : absolute.pathname;
    return finish(path, absolute.searchParams);
  }

  const relative = tryParseUrl(rawPath, RELATIVE_BASE);
  if (relative) return finish(relative.pathname, relative.searchParams);

  return finish(stripQueryAndFragment(rawPath), new URLSearchParams());
}

export function normalizeIncomingPath(rawPath: string): string {
  return parseIncomingLink(rawPath).pathname;
}

function finish(rawPathname: string, params: URLSearchParams): IncomingLink {
  let pathname = rawPathname;
  if (pathname === '') pathname = '/';
  else if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  if (pathname.startsWith('/p/')) pathname = pathname.substring(2);
  return { pathname, params };
}

function stripQueryAndFragment(raw: string): string {
  let out = raw;
  const q = out.indexOf('?');
  if (q !== -1) out = out.substring(0, q);
  const hash = out.indexOf('#');
  if (hash !== -1) out = out.substring(0, hash);
  return out;
}
