import type { TranslationKey } from '@skkuverse/shared';

/**
 * WHY: where the gate is closed, the same sheet and detents with no body and the plain campus name, so a
 * store build shows neither the feed nor a stand-in for it, and no screen reader names it.
 */
export function mapRootSheetOf(open: boolean): { body: 'feed' | null; label: TranslationKey } {
  return open ? { body: 'feed', label: 'thisWeek.a11y.sheet' } : { body: null, label: 'map.sheet.a11y.root' };
}
