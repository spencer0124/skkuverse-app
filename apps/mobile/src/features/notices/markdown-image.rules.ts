/**
 * CONTRACT(skkuverse-crawler): skkuverse-crawler/py/src/skkuverse_crawler/shared/html_to_markdown.py prefixes
 * an image's alt with `{WxH}`, `{wN}` or `{hN}`.
 */
export function toImageSizeHint(alt?: string): {
  width?: number;
  height?: number;
  cleanAlt: string;
} {
  if (!alt) return { cleanAlt: '' };
  const full = alt.match(/^\{(\d+)x(\d+)\}\s?(.*)/s);
  if (full) return { width: +full[1], height: +full[2], cleanAlt: full[3] };
  const wOnly = alt.match(/^\{w(\d+)\}\s?(.*)/s);
  if (wOnly) return { width: +wOnly[1], cleanAlt: wOnly[2] };
  const hOnly = alt.match(/^\{h(\d+)\}\s?(.*)/s);
  if (hOnly) return { height: +hOnly[1], cleanAlt: hOnly[2] };
  return { cleanAlt: alt };
}
