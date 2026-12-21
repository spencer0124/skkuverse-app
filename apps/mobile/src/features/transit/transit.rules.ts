import type { Campus } from '@skkuverse/shared';
import { MAP_DETENT_RANK, type MapDetent } from '@/features/map/sheet-detents.constants';
import type { TransitSection } from './transit.types';

export function toInfoUrl(features: Record<string, unknown>[]): string | undefined {
  const info = features.find((f) => f.type === 'info');
  return info?.url as string | undefined;
}

export function sectionsForCampus(sections: readonly TransitSection[], campus: Campus): TransitSection[] {
  return sections.filter((s) => s.campus === null || s.campus === campus);
}

export function withoutSectionTitles(sections: readonly TransitSection[]): TransitSection[] {
  return sections.map((s) => ({ ...s, title: null }));
}

export function isRootPullDown(from: MapDetent, to: MapDetent, opening: MapDetent): boolean {
  const startedAtOrAboveOpening = MAP_DETENT_RANK[from] >= MAP_DETENT_RANK[opening];
  const endedBelowOpening = MAP_DETENT_RANK[to] < MAP_DETENT_RANK[opening];
  return startedAtOrAboveOpening && endedBelowOpening;
}
