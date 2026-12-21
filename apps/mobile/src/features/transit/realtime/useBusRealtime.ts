import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useNow } from '@/platform/clock';
import { useRouter } from 'expo-router';
import { logBusContentSelect, logBusRouteOpen } from '@/platform/analytics';
import { asEntrySource } from '@/platform/analytics.rules';
import { useTransitLoadError } from '../components/useTransitLoadError';
import { useRealtimeArrivals } from './components/useRealtimeArrivals';
import { useServerClockOffset } from '../components/useServerClockOffset';
import { useResumedAt } from './components/useResumedAt';
import { useAwaitingFreshPoll } from './components/useAwaitingFreshPoll';
import { useBusConfig } from '../useBusConfig';
import { useLiveGroup } from './useLiveGroup';
import { toInfoUrl } from '../transit.rules';
import { isPlaced } from './line.rules';

export function useBusRealtime(groupId: string, source: string | undefined) {
  const router = useRouter();
  const { data: config, isLoading: configLoading, isError: configError } = useBusConfig(groupId);
  useTransitLoadError('bus_config', groupId, configError && !config);

  const isRealtime = config?.screenType === 'realtime';
  const screenConfig = isRealtime ? config.screen : undefined;

  const openedGroupId = useRef<string | null>(null);
  useEffect(() => {
    if (!config || !groupId || openedGroupId.current === groupId) return;
    openedGroupId.current = groupId;
    logBusRouteOpen({
      routeId: groupId,
      routeLabel: config.label,
      screenType: 'realtime',
      source: asEntrySource(source),
    });
  }, [config, groupId, source]);

  const { data: live, dataUpdatedAt, refetch } = useLiveGroup(
    screenConfig?.liveEndpoint,
    screenConfig?.refreshInterval,
  );

  const clockOffsetMs = useServerClockOffset(live?.serverNowMs, dataUpdatedAt);
  const nowMs = useNow(1000);
  const resumedAtMs = useResumedAt(nowMs);
  const awaitingFreshPoll = useAwaitingFreshPoll(dataUpdatedAt, resumedAtMs, nowMs);
  const arrivals = useRealtimeArrivals(
    live,
    clockOffsetMs,
    screenConfig?.hasLowFloor ?? false,
    awaitingFreshPoll,
    nowMs,
  );
  const vehicles = useMemo(() => live?.vehicles.filter(isPlaced) ?? [], [live]);
  const pollerStopped = live?.updatedAtMs === null;

  const infoUrl = screenConfig ? toInfoUrl(screenConfig.features) : undefined;

  const handleInfoPress = useCallback(() => {
    if (!infoUrl || !config) return;
    logBusContentSelect({ content_type: 'realtime_info', item_id: groupId ?? '' });
    router.push({
      pathname: '/webview',
      params: {
        title: config.label,
        color: config.card.themeColor,
        url: infoUrl,
      },
    } as never);
  }, [infoUrl, config, router, groupId]);

  return {
    config,
    configLoading,
    screenConfig,
    vehicles,
    pollerStopped,
    dataUpdatedAt,
    resumedAtMs,
    awaitingFreshPoll,
    nowMs,
    refetch,
    arrivals,
    clockOffsetMs,
    infoUrl,
    handleInfoPress,
  };
}
