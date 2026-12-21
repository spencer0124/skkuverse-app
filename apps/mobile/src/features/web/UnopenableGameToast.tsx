import { useEffect, useState } from 'react';
import { Toast } from '@skkuverse/sds';
import { useT } from '@skkuverse/shared';
import { unopenableGameTap } from './web.service';

export function UnopenableGameToast() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  useEffect(() => unopenableGameTap.subscribe(() => setOpen(true)), []);
  return (
    <Toast
      open={open}
      position="top"
      text={t('game.unavailable')}
      icon={<Toast.Icon type="error" />}
      onClose={() => setOpen(false)}
    />
  );
}
