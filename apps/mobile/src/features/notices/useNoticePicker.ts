import { useMemo, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useAuthStore,
  useNotificationStore,
  useSettingsStore,
  useT,
  type Campus,
  type TranslationKey,
} from '@skkuverse/shared';
import { useSemanticColors } from '@skkuverse/sds';
import { setPickerSelectionRemote } from '@/features/notifications/notifications.service';
import { logHandledError } from '@/platform/crashlytics';
import { logNoticesContentSelect } from '@/platform/analytics';
import { DEPT_TAB_KEY } from './notices.constants';
import { filterPickerSources } from './source-filters.rules';
import { findCollegeUmbrella, recommendCollegeMates } from './college-recommendation.rules';
import { useNoticeTabs } from './useNoticeTabs';
import type { TabSource } from './notices.types';

interface PickerSection {
  title: string;
  data: TabSource[];
}

const PICKER_SET_ERROR_LABEL = 'notifications/picker-set';

const CAMPUS_HEADER_KEY: Record<Campus, TranslationKey> = {
  hssc: 'campus.hssc',
  nsc: 'campus.nsc',
};

export function useNoticePicker(tabKey: string) {
  const router = useRouter();
  const { t } = useT();
  const color = useSemanticColors();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const chipMaxWidth = Math.min(Math.round(screenW * 0.6), 360);

  const { data: tabsConfig } = useNoticeTabs();
  const tab = useMemo(
    () => tabsConfig?.tabs.find((tt) => tt.key === tabKey) ?? null,
    [tabsConfig, tabKey],
  );

  const pickerSelections = useNotificationStore(
    (s) => s.preferences.pickerSelections ?? {},
  );
  const uid = useAuthStore((s) => s.uid);
  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  const subscriptionUid = !isAnonymous ? uid : null;

  const primaryDeptId = useSettingsStore((s) => s.primaryDeptId);
  const preferredCampus = useSettingsStore((s) => s.preferredCampus);

  const [storedIdsAtMount] = useState<string[]>(() => {
    if (!tab || tab.tabMode !== 'picker' || !tab.picker) return [];
    const validIds = new Set(tab.picker.sources.map((sc) => sc.id));
    return (pickerSelections[tab.key] ?? []).filter((id) => validIds.has(id));
  });
  const [pending, setPending] = useState<string[]>(storedIdsAtMount);
  const [query, setQuery] = useState('');

  const sources = useMemo<TabSource[]>(
    () =>
      tab?.tabMode === 'picker' && tab.picker
        ? filterPickerSources(tab.picker.sources, { showUnsupported: true })
        : [],
    [tab],
  );

  const [unsupportedTapped, setUnsupportedTapped] = useState<TabSource | null>(
    null,
  );
  const umbrella = useMemo(
    () =>
      unsupportedTapped ? findCollegeUmbrella(unsupportedTapped, sources) : null,
    [unsupportedTapped, sources],
  );

  const sourceById = useMemo(
    () => new Map(sources.map((s) => [s.id, s])),
    [sources],
  );

  const maxSelection =
    tab?.tabMode === 'picker' && tab.picker ? tab.picker.maxSelection : 1;

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return sources;
    return sources.filter((s) => s.name.includes(q));
  }, [sources, query]);

  const sections = useMemo<PickerSection[]>(() => {
    if (!tab || filtered.length === 0) return [];
    if (tab.key === DEPT_TAB_KEY) {
      const primary = primaryDeptId
        ? sources.find((s) => s.id === primaryDeptId) ?? null
        : null;
      const { recommended, others } = recommendCollegeMates(primary, filtered);
      const out: PickerSection[] = [];
      if (recommended.length > 0) {
        out.push({
          title: t('onboarding.interestDept.recommendedSection'),
          data: recommended,
        });
      }
      out.push({
        title:
          recommended.length > 0
            ? t('onboarding.interestDept.othersSection')
            : '',
        data: others,
      });
      return out;
    }
    const otherCampus: Campus = preferredCampus === 'hssc' ? 'nsc' : 'hssc';
    const bothBucket: TabSource[] = [];
    const userBucket: TabSource[] = [];
    const otherBucket: TabSource[] = [];
    for (const src of filtered) {
      if (src.campus === 'both' || src.campus == null) {
        bothBucket.push(src);
      } else if (src.campus === preferredCampus) {
        userBucket.push(src);
      } else {
        otherBucket.push(src);
      }
    }
    const sectionCount =
      (bothBucket.length > 0 ? 1 : 0) +
      (userBucket.length > 0 ? 1 : 0) +
      (otherBucket.length > 0 ? 1 : 0);
    const showHeaders = sectionCount > 1;
    const out: PickerSection[] = [];
    if (bothBucket.length > 0) {
      out.push({
        title: showHeaders ? t('campus.both') : '',
        data: bothBucket,
      });
    }
    if (userBucket.length > 0) {
      out.push({
        title: showHeaders ? t(CAMPUS_HEADER_KEY[preferredCampus]) : '',
        data: userBucket,
      });
    }
    if (otherBucket.length > 0) {
      out.push({
        title: showHeaders ? t(CAMPUS_HEADER_KEY[otherCampus]) : '',
        data: otherBucket,
      });
    }
    return out;
  }, [tab, filtered, primaryDeptId, preferredCampus, sources, t]);

  const handleToggle = (id: string) => {
    setPending((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= maxSelection) return prev;
      return [...prev, id];
    });
  };

  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const canConfirm = pending.length > 0 && !saving;

  const handleConfirm = async () => {
    if (!canConfirm || !tab || !subscriptionUid) return;
    logNoticesContentSelect({
      content_type: 'picker_done',
      item_id: `${tab.key}/${pending.length}`,
    });
    setSaving(true);
    setSaveFailed(false);
    try {
      const selfHealSeed = { pickerSelections: { [tab.key]: pending }, onboarded: true };
      await setPickerSelectionRemote(subscriptionUid, tab.key, pending, selfHealSeed);
      router.back();
    } catch (e) {
      logHandledError(PICKER_SET_ERROR_LABEL, e);
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (saving) return;
    logNoticesContentSelect({
      content_type: 'picker_close',
      item_id: tab?.key ?? 'unknown',
    });
    router.back();
  };

  return {
    color,
    insets,
    chipMaxWidth,
    tab,
    umbrella,
    sourceById,
    maxSelection,
    sections,
    handleToggle,
    canConfirm,
    handleConfirm,
    handleClose,
    pending,
    query,
    setQuery,
    unsupportedTapped,
    setUnsupportedTapped,
    saving,
    saveFailed,
    setSaveFailed,
    t,
  };
}
