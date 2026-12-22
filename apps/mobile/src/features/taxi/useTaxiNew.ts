import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { track } from '@/platform/analytics';
import { readNowOutsideRender } from '@/platform/clock';
import { logHandledError } from '@/platform/crashlytics';
import {
  toDateChoices,
  toDefaultDraft,
  toIssueMessage,
  validateDraft,
  type TaxiDraft,
  type TaxiDraftField,
  type TaxiDraftIssue,
} from './compose.rules';
import { TAXI_BOARD_KEY, TAXI_HISTORY_KEY, createTaxiPost } from './taxi.repository';
import { NOTE_MAX, PLACE_DETAIL_MAX } from './taxi.constants';
import { clampCodePoints, codePointLength, toRefusalMessage, toSingleLine } from './taxi.rules';
import { useTaxiPlaces } from './useTaxiPlaces';

export type TaxiPlaceSide = 'from' | 'to';

export function useTaxiNew() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<TaxiDraft>(() => toDefaultDraft(readNowOutsideRender()));
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<TaxiDraftIssue[]>([]);
  const [isWheelHeld, setWheelHeld] = useState(false);
  const places = useTaxiPlaces();

  const create = useMutation({
    mutationFn: createTaxiPost,
    onSuccess: (postId) => {
      void queryClient.invalidateQueries({ queryKey: TAXI_BOARD_KEY });
      void queryClient.invalidateQueries({ queryKey: TAXI_HISTORY_KEY });
      track('item_action', { view: 'taxi_post', item_id: postId, action: 'create' });
      router.replace({ pathname: '/taxi/[postId]', params: { postId } } as never);
    },
    onError: (err) => {
      logHandledError('taxi/create', err);
      setError(toRefusalMessage(err, 'createTaxiPost'));
    },
  });

  const edit = (field: TaxiDraftField, next: (prev: TaxiDraft) => TaxiDraft) => {
    setError(null);
    setIssues((prev) => prev.filter((issue) => issue.field !== field));
    setDraft(next);
  };

  const issueOf = (field: TaxiDraftField): string | null => {
    const issue = issues.find((candidate) => candidate.field === field);
    return issue ? toIssueMessage(issue) : null;
  };

  return {
    draft,
    dateChoices: toDateChoices(readNowOutsideRender()),
    noteCounter: `${codePointLength(draft.note)}/${NOTE_MAX}`,
    issueOf,
    error,
    creating: create.isPending,
    canScrollPage: !isWheelHeld,
    choices: places.choices,
    placesStatus: places.status,
    onRetryPlaces: places.retry,
    onPlaceChoice: (side: TaxiPlaceSide, group: string) => {
      const choice = places.choices.find((candidate) => candidate.group === group);
      if (choice) edit(side, (prev) => ({ ...prev, [side]: { ...prev[side], choice } }));
    },
    onPlaceDetail: (side: TaxiPlaceSide, text: string) =>
      edit(side, (prev) => ({ ...prev, [side]: { ...prev[side], detail: clampCodePoints(toSingleLine(text), PLACE_DETAIL_MAX) } })),
    onDate: (dateKey: string) => edit('when', (prev) => ({ ...prev, dateKey })),
    onMinute: (minute: number) => edit('when', (prev) => ({ ...prev, minute })),
    onWheelHold: setWheelHeld,
    onNote: (note: string) => edit('note', (prev) => ({ ...prev, note: clampCodePoints(toSingleLine(note), NOTE_MAX) })),
    onSubmit: () => {
      if (create.isPending) return;
      const check = validateDraft(draft, readNowOutsideRender());
      setError(null);
      if (!check.ok) {
        setIssues(check.issues);
        return;
      }
      setIssues([]);
      create.mutate(check.request);
    },
  };
}
