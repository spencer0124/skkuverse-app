export function hexToColor(hex: string | undefined, fallback: string): string {
  if (!hex) return fallback;
  const normalized = hex.startsWith('#') ? hex : `#${hex}`;
  if (!/^#[\dA-Fa-f]{3,8}$/.test(normalized)) return fallback;
  return normalized;
}
