export interface MiniAppTarget {
  id: string;
  path?: string;
}

const TARGET_RE = /^([a-z0-9-]+)(\/.*)?$/;
// WHATWG URL parses `//evil.com` and `/\evil.com` as a new authority, so neither may start a path.
const ROOT_RELATIVE_PATH_RE = /^\/(?![/\\])[^\s]*$/;
const WHITESPACE_RE = /\s/;

export function parseMiniAppTarget(value: unknown): MiniAppTarget | null {
  if (typeof value !== 'string' || value === '' || WHITESPACE_RE.test(value)) {
    return null;
  }
  const match = TARGET_RE.exec(value);
  if (!match) return null;
  const [, id, path] = match;
  if (!id) return null;
  if (path === undefined) return { id };
  if (!ROOT_RELATIVE_PATH_RE.test(path)) return null;
  return { id, path };
}

export function resolveMiniAppUrl(startUrl: string, path: string | undefined): string {
  if (!path) return startUrl;
  try {
    const base = new URL(startUrl);
    const resolved = new URL(path, base);
    return resolved.origin === base.origin ? resolved.toString() : startUrl;
  } catch {
    return startUrl;
  }
}

export function miniAppTargetForUrl(
  url: string,
  origins: Readonly<Record<string, string>>,
): MiniAppTarget | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  const id = origins[parsed.origin];
  if (!id) return null;
  return parseMiniAppTarget(`${id}${parsed.pathname}${parsed.search}${parsed.hash}`) ?? { id };
}
