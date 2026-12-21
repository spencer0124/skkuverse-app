import { useCallback, useEffect, useRef } from 'react';
import {
  authStore,
  bookmarkKey,
  useBookmarkStore,
  type BookmarkEntry,
} from '@skkuverse/shared';
import {
  saveBookmark,
  removeBookmark,
  toPendingBookmark,
  type BookmarkFields,
} from './notices.repository';
import { logBookmarkSave, logBookmarkUnsave } from '@/platform/analytics';
import { logHandledError } from '@/platform/crashlytics';
import { DEV_ALWAYS_SHOW } from '@/features/feedback/feedback.constants';
import { classifyBookmarkToggleError } from './bookmark-errors.rules';
import type { NoticeDetail } from './notices.types';

export type ToggleOutcome = 'saved' | 'removed' | 'auth-required' | 'failed';

export interface UseBookmarkOptions {
  onReviewEligible?: (count: number) => void;
}

const MIN_BOOKMARKS_FOR_REVIEW_PROMPT = 2;

interface BookmarkTarget {
  sourceId: string;
  articleNo: number;
}

type WriteSettlement = 'confirmed' | 'queued' | 'rejected';

async function settleBookmarkWrite(
  write: () => Promise<void>,
  onRejected: { revert: () => void; errorLabel: string },
): Promise<WriteSettlement> {
  try {
    await write();
    return 'confirmed';
  } catch (err) {
    if (classifyBookmarkToggleError(err) === 'transient') return 'queued';
    onRejected.revert();
    logHandledError(onRejected.errorLabel, err);
    return 'rejected';
  }
}

async function removeSavedBookmark(
  uid: string,
  target: BookmarkTarget,
  prior: BookmarkEntry,
): Promise<ToggleOutcome> {
  const key = bookmarkKey(target.sourceId, target.articleNo);
  useBookmarkStore.getState().applyLocal(key, null);
  const settlement = await settleBookmarkWrite(() => removeBookmark(uid, key), {
    revert: () => useBookmarkStore.getState().applyLocal(key, prior),
    errorLabel: 'bookmarks/unsave-permanent',
  });
  if (settlement === 'rejected') return 'failed';
  if (settlement === 'confirmed') logBookmarkUnsave(target);
  return 'removed';
}

function afterBookmarkIconFlip(run: () => void): void {
  requestAnimationFrame(run);
}

export function useBookmark(
  sourceId: string,
  articleNo: number,
  options?: UseBookmarkOptions,
) {
  const key = bookmarkKey(sourceId, articleNo);
  const entry = useBookmarkStore((s) => s.entries[key] ?? null);
  const isSaved = entry !== null;

  const optsRef = useRef<UseBookmarkOptions | undefined>(options);
  useEffect(() => {
    optsRef.current = options;
  }, [options]);

  const toggle = useCallback(
    async (notice: NoticeDetail): Promise<ToggleOutcome> => {
      const auth = authStore.getState();
      if (auth.isAnonymous || !auth.uid) return 'auth-required';
      const uid = auth.uid;

      const priorEntry = useBookmarkStore.getState().entries[key] ?? null;
      if (priorEntry) return removeSavedBookmark(uid, { sourceId, articleNo }, priorEntry);

      const fields = toBookmarkFields(notice);
      useBookmarkStore.getState().applyLocal(key, toPendingBookmark(fields));
      const settlement = await settleBookmarkWrite(() => saveBookmark(uid, key, fields), {
        revert: () => useBookmarkStore.getState().applyLocal(key, null),
        errorLabel: 'bookmarks/save-permanent',
      });
      if (settlement === 'rejected') return 'failed';
      if (settlement === 'confirmed') logBookmarkSave({ sourceId, articleNo });
      maybeFireReviewPrompt();
      return 'saved';

      function maybeFireReviewPrompt() {
        const opts = optsRef.current;
        if (!opts?.onReviewEligible) return;
        const count = Object.keys(useBookmarkStore.getState().entries).length;
        if (!DEV_ALWAYS_SHOW && count < MIN_BOOKMARKS_FOR_REVIEW_PROMPT) return;
        const onReviewEligible = opts.onReviewEligible;
        afterBookmarkIconFlip(() => onReviewEligible(count));
      }
    },
    [key, sourceId, articleNo],
  );

  const unsave = useCallback(async (): Promise<ToggleOutcome> => {
    const auth = authStore.getState();
    if (auth.isAnonymous || !auth.uid) return 'auth-required';
    const uid = auth.uid;
    const prior = useBookmarkStore.getState().entries[key];
    if (!prior) return 'removed';
    return removeSavedBookmark(uid, { sourceId, articleNo }, prior);
  }, [key, sourceId, articleNo]);

  return { isSaved, entry, toggle, unsave };
}

function toBookmarkFields(notice: NoticeDetail): BookmarkFields {
  return {
    sourceId: notice.sourceId,
    articleNo: notice.articleNo,
    title: notice.title,
    department: notice.department,
    date: notice.date,
    sourceUrl: notice.sourceUrl,
    hasContent: Boolean(notice.contentMarkdown),
    hasAttachments: (notice.attachments?.length ?? 0) > 0,
  };
}
