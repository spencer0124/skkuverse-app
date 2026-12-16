export type InstallCampaign = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
};

/** WHY: a link's author writes these by hand, so a value that could be an address or a URL is dropped. */
const CAMPAIGN_VALUE = /^[\p{L}\p{N}_.()\- ]+$/u;

/**
 * WHY: campaign fields alone. The referrer can also hold a click id (`gclid`), which stands for one
 * person's tap on an ad.
 */
export function installCampaign(referrer: string): InstallCampaign {
  const params = new URLSearchParams(referrer);
  const field = (name: keyof InstallCampaign) => {
    const value = params.get(name) ?? '';
    return CAMPAIGN_VALUE.test(value) ? value : undefined;
  };
  return {
    utm_source: field('utm_source'),
    utm_medium: field('utm_medium'),
    utm_campaign: field('utm_campaign'),
    utm_content: field('utm_content'),
  };
}
