export function faviconUrl(pageUrl: string, size = 128): string | null {
  try {
    const u = new URL(pageUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const params = `client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(u.origin)}&size=${size}`;
    return `https://t1.gstatic.com/faviconV2?${params}`;
  } catch {
    return null;
  }
}
