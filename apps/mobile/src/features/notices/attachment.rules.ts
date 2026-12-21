import type { NoticeImage } from './notices.types';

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

const EDGE_ALLOWLISTED_THUMBNAIL_TRANSFORM = 'width=216,height=216,fit=cover,gravity=auto,format=auto,anim=false';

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
  return `${FILES_ORIGIN}/cdn-cgi/image/${EDGE_ALLOWLISTED_THUMBNAIL_TRANSFORM}${PROXY_ATTACHMENT_PATH}?${params.toString()}`;
}
