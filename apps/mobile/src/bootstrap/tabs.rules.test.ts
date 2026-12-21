import { describe, expect, it } from 'vitest';
import { VALID_TABS, screenToTabRoute, tabRouteOfSegments, tabRouteToScreen } from './tabs.rules';

describe('tab mapping', () => {
  it('maps every tab to the screen of the same name and back', () => {
    expect(VALID_TABS).toStrictEqual(['home', 'campus', 'transit', 'notices']);
    for (const tab of VALID_TABS) {
      expect(tabRouteToScreen(tab)).toBe(tab);
      expect(screenToTabRoute(tab)).toBe(tab);
    }
  });

  it.each(['index', 'search', '(tabs)', '', 'Home'])('reads the non-tab screen %j as no tab', (name) => {
    expect(screenToTabRoute(name)).toBe(null);
  });
});

describe('tabRouteOfSegments', () => {
  it.each([
    [['(tabs)', 'home'], 'home'],
    [['(tabs)', 'notices'], 'notices'],
    [['(tabs)', 'notices', '[sourceId]'], 'notices'],
    [['(tabs)'], null],
    [['(tabs)', 'search'], null],
    [['notices'], null],
    [[], null],
  ] as const)('reads %j as tab %j', (segments, tab) => {
    expect(tabRouteOfSegments(segments)).toBe(tab);
  });
});
