import { useEffect, useState } from 'react';
import { Toast } from '@skkuverse/sds';
import { useT, type TranslationKey } from '@skkuverse/shared';
import { sharedNoticeLinkFailure } from './share-link.service';
import type { SharedNoticeFailure } from './share-link.rules';

const MESSAGE_KEYS = {
  not_found: 'notices.sharedLink.notFound',
  unavailable: 'notices.sharedLink.unavailable',
} as const satisfies Record<SharedNoticeFailure, TranslationKey>;

export function SharedNoticeLinkToast() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [lastFailure, setLastFailure] = useState<SharedNoticeFailure>('unavailable');

  useEffect(
    () =>
      sharedNoticeLinkFailure.subscribe((next) => {
        setLastFailure(next);
        setOpen(true);
      }),
    [],
  );

  return (
    <Toast
      open={open}
      position="top"
      text={t(MESSAGE_KEYS[lastFailure])}
      icon={<Toast.Icon type="error" />}
      onClose={() => setOpen(false)}
    />
  );
}
