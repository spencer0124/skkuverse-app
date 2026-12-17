import type { NoticeImage } from './notices.types';

/** WHY: binary formats the in-app browser cannot render, so they only download. */
const NO_PREVIEW_EXTS = new Set([
  '.hwp',
  '.hwpx',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.zip',
]);

function getExtension(name: string): string {
  return (name.match(/\.[^.]+$/) ?? [''])[0].toLowerCase();
}

export function canPreview(name: string): boolean {
  return !NO_PREVIEW_EXTS.has(getExtension(name));
}

const FILES_ORIGIN = 'https://files.skkuverse.com';
const PROXY_ATTACHMENT_PATH = '/notices/proxy/attachment';

/** WHY: the edge accepts only this exact string, so a thumbnail never asks for another size or fit. */
const THUMBNAIL_OPTIONS = 'width=216,height=216,fit=cover,gravity=auto,format=auto,anim=false';

/** WHY: some department servers block hotlinks, so the proxy adds the Referer and gnuboard's PHPSESSID. */
export function buildAttachmentUrl(
  url: string,
  sourceUrl: string,
  mode: 'inline' | 'download',
  name?: string,
): string {
  const params = new URLSearchParams({ url, referer: sourceUrl, mode });
  if (name) params.set('name', name);
  return `${FILES_ORIGIN}${PROXY_ATTACHMENT_PATH}?${params.toString()}`;
}

export function buildThumbnailUrl({ url, referer }: NoticeImage): string {
  const params = new URLSearchParams({ url, referer, mode: 'inline' });
  return `${FILES_ORIGIN}/cdn-cgi/image/${THUMBNAIL_OPTIONS}${PROXY_ATTACHMENT_PATH}?${params.toString()}`;
}
