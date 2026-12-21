import type { TabRoute } from '@skkuverse/shared';

export const VALID_TABS: readonly TabRoute[] = ['home', 'campus', 'transit', 'notices'];

export function tabRouteToScreen(tab: TabRoute): string {
  return tab;
}

export function screenToTabRoute(name: string): TabRoute | null {
  if (name === 'home' || name === 'campus' || name === 'transit' || name === 'notices') {
    return name;
  }
  return null;
}

export function tabRouteOfSegments(segments: readonly string[]): TabRoute | null {
  return segments[0] === '(tabs)' ? screenToTabRoute(segments[1] ?? '') : null;
}

export function tabRootOfSegments(segments: readonly string[]): TabRoute | null {
  return segments.length === 2 ? tabRouteOfSegments(segments) : null;
}
