import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { openAppFirst } from '@/features/web/web.service';
import { KAKAO_CHANNEL } from '@/features/settings/settings.constants';
import { track } from '@/platform/analytics';
import type { ItemAction } from '@/platform/analytics.rules';
import { logHandledError } from '@/platform/crashlytics';
import { openExternalUrl } from '@/platform/handoff';
import { OPENABLE_APP_SCHEMES } from '../../../../config/external-apps';
import {
  TAXI_BOARD_KEY,
  TAXI_HISTORY_KEY,
  addTaxiComment,
  deleteTaxiComment,
  deleteTaxiPost,
  joinTaxiPost,
  leaveTaxiPost,
  removeTaxiParticipant,
  setTaxiPostClosed,
} from '../taxi.repository';
import { isCommentValid, toRefusalMessage } from '../taxi.rules';
import type { TaxiPost } from '../taxi.types';
import type { TaxiPostMenuAction } from './post-menu.rules';
import type { TaxiReportTarget } from './useTaxiReport';

export type TaxiConfirm = { kind: 'remove'; uid: string; tag: string } | { kind: 'delete' };

interface Job {
  run: () => Promise<void>;
  action?: ItemAction;
  done?: () => void;
}

export function useTaxiPostActions(post: TaxiPost | null) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<TaxiConfirm | null>(null);
  const [draftComment, setDraftComment] = useState('');
  const [reportTarget, setReportTarget] = useState<TaxiReportTarget | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const job = useMutation({
    mutationFn: (next: Job) => next.run(),
    onSuccess: (_data, next) => {
      void queryClient.invalidateQueries({ queryKey: TAXI_BOARD_KEY });
      void queryClient.invalidateQueries({ queryKey: TAXI_HISTORY_KEY });
      if (next.action && post) track('item_action', { view: 'taxi_post', item_id: post.id, action: next.action });
      next.done?.();
    },
    onError: (err) => {
      logHandledError('taxi/action', err);
      setNotice(toRefusalMessage(err));
    },
  });

  const start = (next: Job) => {
    if (!job.isPending) job.mutate(next);
  };

  const onToggleClosed = () => post && start({ run: () => setTaxiPostClosed(post.id, !post.closedByAuthor) });
  const onLeave = () => post && start({ run: () => leaveTaxiPost(post.id), action: 'leave' });
  const openReport = (commentId: string | null) => post && setReportTarget({ postId: post.id, commentId });
  const askDelete = () => setConfirm({ kind: 'delete' });
  const onInquire = () => void openAppFirst(KAKAO_CHANNEL, openExternalUrl, OPENABLE_APP_SCHEMES);
  const menuHandlers: Record<TaxiPostMenuAction, () => void> = {
    close: onToggleClosed,
    reopen: onToggleClosed,
    leave: onLeave,
    report: () => openReport(null),
    inquire: onInquire,
    delete: askDelete,
  };

  return {
    notice,
    confirm,
    reportTarget,
    draftComment,
    busy: job.isPending,
    closeNotice: () => setNotice(null),
    showNotice: setNotice,
    dismissConfirm: () => setConfirm(null),
    askRemove: (uid: string, tag: string) => setConfirm({ kind: 'remove', uid, tag }),
    openReport,
    closeReport: () => setReportTarget(null),
    onDraftComment: setDraftComment,
    onJoin: () => post && start({ run: () => joinTaxiPost(post.id), action: 'join' }),
    onConfirm: () => {
      const target = confirm;
      setConfirm(null);
      if (!post || target === null) return;
      if (target.kind === 'remove') start({ run: () => removeTaxiParticipant(post.id, target.uid) });
      else start({ run: () => deleteTaxiPost(post.id), done: () => router.dismissTo('/taxi' as never) });
    },
    onSendComment: () => {
      if (!post || !isCommentValid(draftComment)) return;
      start({ run: () => addTaxiComment(post.id, draftComment.trim()), action: 'comment', done: () => setDraftComment('') });
    },
    onDeleteComment: (commentId: string) => post && start({ run: () => deleteTaxiComment(post.id, commentId) }),
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
    onMenuPick: (action: TaxiPostMenuAction) => menuHandlers[action](),
  };
}
