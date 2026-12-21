import { useBookmarkStore, useSettingsStore, type BookmarkEntry, type PreferencesDocument } from '@skkuverse/shared';
import { assembleOnboardingPickerSelections } from './onboarding/picker-selections.rules';
import { onBookmarksChanged } from './notices.repository';

export { externalNoticeLinkQueue as pendingExternalNoticeLink } from './notices.store';

export function onboardingRestore(): { pickerSelections: Record<string, string[]>; onboarded: true } | undefined {
  const settings = useSettingsStore.getState();
  return settings.onboardingCompleted
    ? {
        pickerSelections: assembleOnboardingPickerSelections({
          campus: settings.preferredCampus,
          primaryDeptId: settings.primaryDeptId,
          interestDeptIds: settings.interestDeptIds,
          tabsConfig: undefined,
        }),
        onboarded: true,
      }
    : undefined;
}

export function restoreOnboardingFromPreferences(prefs: PreferencesDocument): void {
  if (prefs.onboardedAt == null) return;
  const restoredDeptIds = prefs.pickerSelections?.dept ?? [];
  const restoredPrimary = restoredDeptIds[0] || null;
  useSettingsStore.getState().restoreOnboardingFromRemote({
    primaryDeptId: restoredPrimary,
    interestDeptIds: restoredDeptIds.slice(1, 5),
  });
}

type Listen<T> = (
  subscribe: (onNext: (value: T) => void, onError: (err: unknown) => void) => () => void,
  label: string,
  onNext: (value: T) => void,
) => () => void;

export function listenToBookmarks(uid: string, listen: Listen<Record<string, BookmarkEntry>>): () => void {
  return listen(
    (next, fail) => onBookmarksChanged(uid, next, fail),
    'bookmarks/onSnapshot',
    (entries) => useBookmarkStore.getState().setEntries(entries),
  );
}
