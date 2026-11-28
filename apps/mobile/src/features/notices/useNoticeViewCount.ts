import { useSettingsStore, useT } from '@skkuverse/shared';
import { toViewCountText } from './notice-views.rules';

export function useNoticeViewCount(views: number): string | null {
  const { tpl } = useT();
  const lang = useSettingsStore((s) => s.appLanguage);
  return toViewCountText(views, lang, tpl);
}
