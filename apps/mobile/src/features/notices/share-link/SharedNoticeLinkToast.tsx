import { useEffect, useState } from 'react';
import { Toast } from '@skkuverse/sds';
import { useT, type TranslationKey } from '@skkuverse/shared';
import { sharedNoticeLinkFailure } from './share-link.service';
import type { SharedNoticeFailure } from './share-link.rules';

const MESSAGE_KEYS = {
  not_found: 'notices.sharedLink.notFound',
  unavailable: 'notices.sharedLink.unavailable',
} as const satisfies Record<SharedNoticeFailure, TranslationKey>;

/** WHY: at the top, for the reason `UnopenableGameToast` gives: from the root layout's slot it cannot see the bottom. */
export function SharedNoticeLinkToast() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  // WHY: kept after close, so the text stays put while the toast slides out.
  const [failure, setFailure] = useState<SharedNoticeFailure>('unavailable');

  useEffect(
    () =>
      sharedNoticeLinkFailure.subscribe((next) => {
        setFailure(next);
        setOpen(true);
      }),
    [],
  );

  return (
    <Toast
      open={open}
      position="top"
      text={t(MESSAGE_KEYS[failure])}
      icon={<Toast.Icon type="error" />}
      onClose={() => setOpen(false)}
    />
  );
}
