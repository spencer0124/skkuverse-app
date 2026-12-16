/**
 * Google Play's install referrer, reduced to the campaign fields of the link
 * that led to the install. Nothing that stands for one person gets through.
 */
import { describe, expect, it } from 'vitest';
import { installCampaign } from './analytics-install.rules';

describe('installCampaign', () => {
  it.each([
    ['an organic install', 'utm_source=google-play&utm_medium=organic', { utm_source: 'google-play', utm_medium: 'organic' }],
    [
      'a campaign link',
      'utm_source=poster&utm_medium=qr&utm_campaign=2027%20freshmen&utm_content=library_1F',
      { utm_source: 'poster', utm_medium: 'qr', utm_campaign: '2027 freshmen', utm_content: 'library_1F' },
    ],
    ['a source Play could not name', 'utm_source=(not%20set)&utm_medium=(not%20set)', { utm_source: '(not set)', utm_medium: '(not set)' }],
    ['an ad click, whose id is dropped', 'gclid=EAIaIQobChMI&utm_source=ads', { utm_source: 'ads' }],
    ['a value that is an address or a URL', 'utm_source=a%40example.com&utm_content=https%3A%2F%2Fexample.com', {}],
    ['an empty referrer', '', {}],
  ])('reads %s', (_case, referrer, expected) => {
    // Act
    const campaign = installCampaign(referrer);

    // Assert
    expect(campaign).toEqual(expected);
  });
});
