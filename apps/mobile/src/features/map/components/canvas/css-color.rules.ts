const BARE_HEX_RE = /^[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3}(?:[0-9a-fA-F]{2})?)?$/;

export function toCssColor(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  return BARE_HEX_RE.test(raw) ? `#${raw}` : raw;
}
