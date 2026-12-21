import { APP_LINK_HOSTS } from '../../config/external-apps';

export function isAppLinkUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'https:') return false;
  const host = url.hostname.toLowerCase();
  return APP_LINK_HOSTS.some((listed) => host === listed || host.endsWith(`.${listed}`));
}

export const isMainFrame = (request: { isTopFrame?: boolean }): boolean => request.isTopFrame !== false;

export function handsOffToOs(request: { url: string; isTopFrame?: boolean }): boolean {
  return isMainFrame(request) && isAppLinkUrl(request.url);
}
