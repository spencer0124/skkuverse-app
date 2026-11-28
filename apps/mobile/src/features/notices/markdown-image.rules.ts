import { lexer, walkTokens, type Token, type Tokens } from 'marked';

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

export interface MarkdownImage {
  url: string;
  alt: string;
  hintWidth: number | null;
  hintHeight: number | null;
}

function isImageToken(token: Token): token is Tokens.Image {
  return token.type === 'image';
}

/** WHY: lexed with the options react-native-marked's `useMarkdown` uses, so it finds the images the body route draws. */
export function toMarkdownImages(markdown: string): MarkdownImage[] {
  const images: MarkdownImage[] = [];
  walkTokens(lexer(markdown, { gfm: true }), (token) => {
    if (!isImageToken(token)) return;
    const { width, height, cleanAlt } = toImageSizeHint(token.text);
    images.push({ url: token.href, alt: cleanAlt, hintWidth: width ?? null, hintHeight: height ?? null });
  });
  return images;
}

/** WHY: a body image hinted under this width is an icon, a bullet or an emoticon set in the text, not content to blow up. */
const MIN_SHOWN_IMAGE_WIDTH_PX = 200;

export function isSmallImage(image: MarkdownImage): boolean {
  return image.hintWidth !== null && image.hintWidth < MIN_SHOWN_IMAGE_WIDTH_PX;
}
