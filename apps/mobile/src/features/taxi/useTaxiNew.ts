import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { track } from '@/platform/analytics';
import { readNowOutsideRender } from '@/platform/clock';
import { logHandledError } from '@/platform/crashlytics';
import { taxiSpotsQueryOptions } from './taxi.client';
import {
  spotsOfDeparture,
  toDateChoices,
  toDefaultDraft,
  toDepartRange,
  toDraftWithRoute,
  validateDraft,
  type TaxiDraft,
} from './compose.rules';
import { TAXI_BOARD_KEY, TAXI_HISTORY_KEY, createTaxiPost } from './taxi.repository';
import { NOTE_MAX, PLACE_TEXT_MAX } from './taxi.constants';
import { TAXI_REFUSAL_COPY, clampCodePoints, formatDepartRange, toRefusalMessage, toSingleLine } from './taxi.rules';
import type { TaxiRoute, TaxiSpot } from './taxi.types';

export function useTaxiNew() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<TaxiDraft>(() => toDefaultDraft(readNowOutsideRender()));
  const [error, setError] = useState<string | null>(null);
  const spotsQuery = useQuery(taxiSpotsQueryOptions());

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
      setError(toRefusalMessage(err));
    },
  });

  const edit = (next: Partial<TaxiDraft>) => {
    setError(null);
    setDraft((prev) => ({ ...prev, ...next }));
  };

  const range = toDepartRange(draft);
  const spots = useMemo(() => spotsOfDeparture(spotsQuery.data ?? [], draft.route), [spotsQuery.data, draft.route]);

  return {
    draft,
    dateChoices: toDateChoices(readNowOutsideRender()),
    spots,
    spotsStatus: spotsQuery.isPending ? ('loading' as const) : spotsQuery.isError ? ('error' as const) : ('ready' as const),
    rangeSummary: formatDepartRange(range.departFrom, range.departTo),
    error,
    creating: create.isPending,
    onRetrySpots: () => void spotsQuery.refetch(),
    onRouteChange: (route: TaxiRoute) => {
      setError(null);
      setDraft((prev) => toDraftWithRoute(prev, route));
    },
    onSpotPick: (spot: TaxiSpot) => edit({ spot: { kind: 'listed', id: spot.id, label: spot.label } }),
    onCustomSpot: () => edit({ spot: { kind: 'custom', text: draft.spot?.kind === 'custom' ? draft.spot.text : '' } }),
    onCustomText: (text: string) => edit({ spot: { kind: 'custom', text: clampCodePoints(toSingleLine(text), PLACE_TEXT_MAX) } }),
    onDate: (dateKey: string) => edit({ dateKey }),
    onFromMinute: (fromMinute: number) => edit({ fromMinute }),
    onToMinute: (toMinute: number) => edit({ toMinute }),
    onNote: (note: string) => edit({ note: clampCodePoints(toSingleLine(note), NOTE_MAX) }),
    onSubmit: () => {
      if (create.isPending) return;
      const check = validateDraft(draft, readNowOutsideRender());
      if (!check.ok) {
        setError(TAXI_REFUSAL_COPY[check.reason]);
        return;
      }
      setError(null);
      create.mutate(check.request);
    },
  };
}
