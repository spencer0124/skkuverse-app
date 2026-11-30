/**
 * Previews and the hotlink proxy URL, over the production fixture's attachment.
 */
import { describe, expect, it } from 'vitest';
import detail from './__fixtures__/notice-detail.json';
import { buildAttachmentUrl, buildThumbnailUrl, canPreview } from './attachment.rules';

const attachment = detail.data.attachments[0]!;

describe('the fixture attachment', () => {
  it('is an archive with an uppercase extension, read case-insensitively, so it only downloads', () => {
    // Assert
    expect(canPreview(attachment.name)).toBe(false);
  });

  it('opens through the proxy with its notice page as the referer', () => {
    // Act
    const url = buildAttachmentUrl(attachment.url, detail.data.sourceUrl, 'download', attachment.name);

    // Assert
    const parsed = new URL(url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(
      'https://files.skkuverse.com/notices/proxy/attachment',
    );
    expect(Object.fromEntries(parsed.searchParams)).toEqual({
      url: attachment.url,
      referer: detail.data.sourceUrl,
      mode: 'download',
      name: attachment.name,
    });
  });

  it('leaves the name off an inline proxy URL that has none', () => {
    // Act
    const url = buildAttachmentUrl('https://x.skku.edu/a.pdf', 'https://x.skku.edu/n', 'inline');

    // Assert
    expect(url).toBe(
      'https://files.skkuverse.com/notices/proxy/attachment?url=https%3A%2F%2Fx.skku.edu%2Fa.pdf&referer=https%3A%2F%2Fx.skku.edu%2Fn&mode=inline',
    );
  });
});

describe('the thumbnail URL', () => {
  it('resizes the notice image through the edge, in the one options string it accepts', () => {
    // Act
    const url = buildThumbnailUrl({
      url: 'https://www.skku.edu/_attach/image/2026/10/example-poster.png',
      referer: 'https://www.skku.edu/skku/campus/skk_comm/notice06.do?mode=view&articleNo=140562',
    });

    // Assert
    expect(url).toBe(
      'https://files.skkuverse.com/cdn-cgi/image/width=216,height=216,fit=cover,gravity=auto,format=auto,anim=false/notices/proxy/attachment?url=https%3A%2F%2Fwww.skku.edu%2F_attach%2Fimage%2F2026%2F10%2Fexample-poster.png&referer=https%3A%2F%2Fwww.skku.edu%2Fskku%2Fcampus%2Fskk_comm%2Fnotice06.do%3Fmode%3Dview%26articleNo%3D140562&mode=inline',
    );
  });
});

describe('previews', () => {
  it('previews all but binary documents', () => {
    // Assert
    expect(canPreview('a.pdf')).toBe(true);
    expect(canPreview('a.hwp')).toBe(false);
    expect(canPreview('README')).toBe(true);
  });
});
