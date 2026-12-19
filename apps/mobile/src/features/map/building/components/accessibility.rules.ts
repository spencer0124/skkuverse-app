import type { Accessibility } from '../building.types';

export type AccessibilityKind = 'elevator' | 'toilet';

/** WHY: only what the building has is listed, since an absent row reads as nothing known rather than as a lack. */
export function accessibilityKindsOf(accessibility: Accessibility | undefined): AccessibilityKind[] {
  if (!accessibility) return [];
  const kinds: AccessibilityKind[] = [];
  if (accessibility.elevator) kinds.push('elevator');
  if (accessibility.toilet) kinds.push('toilet');
  return kinds;
}
