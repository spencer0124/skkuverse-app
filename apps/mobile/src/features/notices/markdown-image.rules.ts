import { lexer, walkTokens, type Token, type Tokens } from 'marked';

export function parseCrawlerSizePrefix(alt?: string): {
  width?: number;
  height?: number;
  altWithoutPrefix: string;
} {
  if (!alt) return { altWithoutPrefix: '' };
  const full = alt.match(/^\{(\d+)x(\d+)\}\s?(.*)/s);
  if (full) return { width: +full[1], height: +full[2], altWithoutPrefix: full[3] };
  const wOnly = alt.match(/^\{w(\d+)\}\s?(.*)/s);
  if (wOnly) return { width: +wOnly[1], altWithoutPrefix: wOnly[2] };
  const hOnly = alt.match(/^\{h(\d+)\}\s?(.*)/s);
  if (hOnly) return { height: +hOnly[1], altWithoutPrefix: hOnly[2] };
  return { altWithoutPrefix: alt };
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

/** Lexed with the options react-native-marked's `useMarkdown` uses, so it finds the images the body route draws. */
export function toMarkdownImages(markdown: string): MarkdownImage[] {
  const images: MarkdownImage[] = [];
  walkTokens(lexer(markdown, { gfm: true }), (token) => {
    if (!isImageToken(token)) return;
    const { width, height, altWithoutPrefix } = parseCrawlerSizePrefix(token.text);
    images.push({ url: token.href, alt: altWithoutPrefix, hintWidth: width ?? null, hintHeight: height ?? null });
  });
  return images;
}

const MIN_SHOWN_IMAGE_WIDTH_PX = 200;

export function isSmallImage(image: MarkdownImage): boolean {
  return image.hintWidth !== null && image.hintWidth < MIN_SHOWN_IMAGE_WIDTH_PX;
}
