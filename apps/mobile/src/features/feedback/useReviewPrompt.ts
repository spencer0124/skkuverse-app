import { useCallback, useRef, useState, type ReactNode } from 'react';
import { type SheetRef } from '@skkuverse/sds';
import { useEngagementStore, useT } from '@skkuverse/shared';
import { submitNegativeFeedback } from './feedback.repository';
import type { ReviewPromptHostProps } from './ReviewPromptHost';
import { requestNativeReview } from '@/platform/store-review';
import {
  logReviewPromptDismissed,
  logReviewPromptNegative,
  logReviewPromptPositive,
  logReviewPromptShown,
} from '@/platform/analytics';
import { DEV_ALWAYS_SHOW } from './feedback.constants';
import { shouldShowReviewPrompt, type ReviewPromptReason } from './review-prompt.rules';

export interface UseReviewPromptOptions {
  reason: ReviewPromptReason;
  minInstallAgeMs: number;
  title: string;
  icon: ReactNode;
  resolveContext?: () => { sourceId: string; articleNo: number };
}

export interface UseReviewPromptReturn {
  triggerIfEligible: (count: number) => void;
  host: ReviewPromptHostProps;
}

export function useReviewPrompt({
  reason,
  minInstallAgeMs,
  title,
  icon,
  resolveContext,
}: UseReviewPromptOptions): UseReviewPromptReturn {
  const { t } = useT();
  const helpfulSheetRef = useRef<SheetRef>(null);
  const feedbackSheetRef = useRef<SheetRef>(null);

  // `onDismiss` fires for a swipe-close and for the dismiss after a choice alike, so this ref stops a made choice from also recording 'dismissed'.
  const choiceMadeRef = useRef(false);

  const [isFeedbackSubmitting, setIsFeedbackSubmitting] = useState(false);
  const [showThanks, setShowThanks] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);

  const setOutcome = useEngagementStore((s) => s.setOutcome);
  const markPromptShown = useEngagementStore((s) => s.markPromptShown);

  const triggerIfEligible = useCallback(
    (count: number) => {
      const store = useEngagementStore.getState();
      if (!DEV_ALWAYS_SHOW && !shouldShowReviewPrompt(store, reason, Date.now(), minInstallAgeMs)) {
        return;
      }
      markPromptShown(reason);
      logReviewPromptShown({ reason, count });
      choiceMadeRef.current = false;
      helpfulSheetRef.current?.present?.();
    },
    [reason, minInstallAgeMs, markPromptShown],
  );

  const handlePositive = useCallback(() => {
    choiceMadeRef.current = true;
    setOutcome(reason, 'positive');
    logReviewPromptPositive({ reason });
    void requestNativeReview(reason);
  }, [reason, setOutcome]);

  const recordNegative = useCallback(
    (hasText: boolean) => {
      setOutcome(reason, 'negative');
      logReviewPromptNegative({ reason, hasText });
    },
    [reason, setOutcome],
  );

  const handleNegative = useCallback(() => {
    choiceMadeRef.current = true;
    feedbackSheetRef.current?.present?.();
  }, []);

  const handleDismiss = useCallback(() => {
    if (choiceMadeRef.current) return;
    setOutcome(reason, 'dismissed');
    logReviewPromptDismissed({ reason });
  }, [reason, setOutcome]);

  const handleFeedbackSubmit = useCallback(
    (text: string) => {
      setIsFeedbackSubmitting(true);
      const context = resolveContext?.();
      void submitNegativeFeedback({
        source: reason,
        text,
        noticeRef: context,
      })
        .then((result) => {
          if (result !== 'sent') {
            setToastText(t('feedback.reviewPrompt.retry'));
            return;
          }
          recordNegative(text.length > 0);
          feedbackSheetRef.current?.dismiss?.();
          setShowThanks(true);
        })
        .finally(() => setIsFeedbackSubmitting(false));
    },
    [reason, resolveContext, recordNegative, t],
  );

  const handleFeedbackDismiss = useCallback(() => {
    const history = useEngagementStore.getState().reviewPromptHistory[reason];
    if (history?.lastOutcome == null) recordNegative(false);
  }, [reason, recordNegative]);

  const closeThanks = () => setShowThanks(false);
  const clearToast = () => setToastText(null);

  const host: ReviewPromptHostProps = {
    helpfulSheetRef,
    feedbackSheetRef,
    icon,
    title,
    isFeedbackSubmitting,
    showThanks,
    toastText,
    onPositive: handlePositive,
    onNegative: handleNegative,
    onDismiss: handleDismiss,
    onFeedbackSubmit: handleFeedbackSubmit,
    onFeedbackDismiss: handleFeedbackDismiss,
    closeThanks,
    clearToast,
  };

  return { triggerIfEligible, host };
}
