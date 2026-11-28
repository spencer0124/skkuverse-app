import { describe, expect, it } from 'vitest';
import { isSmallImage, toImageSizeHint, toMarkdownImages, type MarkdownImage } from './markdown-image.rules';

const image = (overrides: Partial<MarkdownImage>): MarkdownImage => ({
  url: 'https://x.skku.edu/a.png',
  alt: '',
  hintWidth: null,
  hintHeight: null,
  ...overrides,
});

describe('toImageSizeHint', () => {
  it.each([
    ['{600x850} 포스터', { width: 600, height: 850, cleanAlt: '포스터' }],
    ['{w300}', { width: 300, cleanAlt: '' }],
    ['{h40} icon', { height: 40, cleanAlt: 'icon' }],
    ['포스터', { cleanAlt: '포스터' }],
    ['', { cleanAlt: '' }],
    [undefined, { cleanAlt: '' }],
  ])('reads %s', (alt, hint) => {
    // Act & Assert
    expect(toImageSizeHint(alt)).toEqual(hint);
  });
});

describe('toMarkdownImages', () => {
  it('finds every image in body order, inside a list, a link and a table too, with its size hint', () => {
    // Arrange
    const markdown = [
      'Intro ![{600x850} poster](https://x.skku.edu/1.png) text.',
      '',
      '- item ![](https://x.skku.edu/2.png)',
      '',
      '[![{w320}](https://x.skku.edu/3.png)](https://x.skku.edu/go)',
      '',
      '| a | b |',
      '| - | - |',
      '| ![{h40}](https://x.skku.edu/4.png) | b |',
    ].join('\n');

    // Act
    const images = toMarkdownImages(markdown);

    // Assert
    expect(images).toEqual([
      { url: 'https://x.skku.edu/1.png', alt: 'poster', hintWidth: 600, hintHeight: 850 },
      { url: 'https://x.skku.edu/2.png', alt: '', hintWidth: null, hintHeight: null },
      { url: 'https://x.skku.edu/3.png', alt: '', hintWidth: 320, hintHeight: null },
      { url: 'https://x.skku.edu/4.png', alt: '', hintWidth: null, hintHeight: 40 },
    ]);
  });

  it('skips a link, image syntax in code and a body with no image', () => {
    // Arrange
    const markdown = '[a](https://x.skku.edu/a.png) `![](https://x.skku.edu/b.png)`\n\n```\n![](https://x.skku.edu/c.png)\n```';

    // Act & Assert
    expect(toMarkdownImages(markdown)).toEqual([]);
    expect(toMarkdownImages('')).toEqual([]);
  });
});

describe('isSmallImage', () => {
  it.each([
    [199, true],
    [200, false],
    [201, false],
  ])('reads a hinted width of %ipx as small: %s', (hintWidth, isSmall) => {
    // Act & Assert
    expect(isSmallImage(image({ hintWidth, hintHeight: 20 }))).toBe(isSmall);
  });

  it('keeps an image with no width hint', () => {
    // Act & Assert
    expect(isSmallImage(image({}))).toBe(false);
    expect(isSmallImage(image({ hintHeight: 16 }))).toBe(false);
  });
});
