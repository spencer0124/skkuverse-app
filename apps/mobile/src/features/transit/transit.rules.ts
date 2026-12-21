import type { Campus } from '@skkuverse/shared';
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
