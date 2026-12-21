/** Expo Router's native-intent `path` may be a full URL or a bare pathname. */

const APP_SCHEME = 'skkuverse:';

const RELATIVE_BASE = 'skkuverse://app';

export interface IncomingLink {
  pathname: string;
  params: URLSearchParams;
}

export function parseIncomingLink(rawPath: string): IncomingLink {
  try {
    const url = new URL(rawPath);
    const path =
      url.protocol === APP_SCHEME && url.hostname
        ? `/${url.hostname.toLowerCase()}${url.pathname}`
        : url.pathname;
    return finish(path, url.searchParams);
  } catch {
  }

  try {
    const url = new URL(rawPath, RELATIVE_BASE);
    return finish(url.pathname, url.searchParams);
  } catch {
    return finish(stripQueryAndFragment(rawPath), new URLSearchParams());
  }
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
