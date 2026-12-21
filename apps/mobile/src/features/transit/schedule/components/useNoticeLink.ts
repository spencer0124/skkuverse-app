import { useMemo } from 'react';
import { handleSduiAction } from '@/features/web/web.service';
import type { LinkAction } from '../../transit.types';

export function useNoticeLink(link: LinkAction | undefined) {
  return useMemo(
    () => link && { onPress: () => handleSduiAction({ ...link, source: 'sdui' }), accessibilityRole: 'link' as const },
    [link],
  );
}
