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

/**
 * QUIRK(ios): iOS asks about iframes too (`isTopFrame: false`), and an embed must keep loading in
 * place; Android reports top frames only and leaves `isTopFrame` unset.
 */
export function handsOffToOs(request: { url: string; isTopFrame?: boolean }): boolean {
  return request.isTopFrame !== false && isAppLinkUrl(request.url);
}
