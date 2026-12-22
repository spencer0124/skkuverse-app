import { useState, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'expo-router';
import {
  kstDate,
  useEngagementStore,
  useT,
} from '@skkuverse/shared';
import {
  logBusContentSelect,
  logBusRouteOpen,
  logBusServiceSwitch,
  track,
} from '@/platform/analytics';
import type { LogBusRouteOpenInputs } from '@/platform/analytics.types';
import { asEntrySource, isPageReturn } from '@/platform/analytics.rules';
import { openMapPlace } from '@/features/web/web.service';
import { useNow } from '@/platform/clock';
import { useTransitLoadError } from '../components/useTransitLoadError';
import { useScheduleRefresh } from './useScheduleRefresh';
import { useOnce } from './components/useOnce';
import { useRememberedService } from './components/useRememberedService';
import { toDayView } from './day-view.rules';
import { getNextBus } from './schedule.rules';
import type { OnStationPress, ScheduleSection } from './schedule.types';
import { groupDaysByWeek, findWeekAndDayIndex, toInitialDayIndex } from './week.rules';
import { resolveScheduleService } from './schedule-config.rules';
import { useBusConfig } from '../useBusConfig';
import { toInfoUrl } from '../transit.rules';

export function useSchedule(
  groupId: string,
  serviceParam: string | undefined,
  dateParam: string | undefined,
  source: string | undefined,
) {
  const router = useRouter();
  const { t, tpl } = useT();
  const {
    data: config,
    isLoading: configLoading,
    isError: configError,
    refetch: refetchConfig,
  } = useBusConfig(groupId);
  const configFailed = configError && !config;
  const configLoad = useTransitLoadError('bus_config', groupId, configFailed, refetchConfig);

  const isSchedule = config?.screenType === 'schedule';
  const screenConfig = isSchedule ? config.screen : undefined;

  const infoUrl = screenConfig ? toInfoUrl(screenConfig.features) : undefined;
  const handleInfoPress = useCallback(() => {
    if (!infoUrl || !config) return;
    logBusContentSelect({ content_type: 'schedule_info', item_id: groupId ?? '' });
    router.push({
      pathname: '/webview',
      params: {
        title: config.label,
        color: config.card.themeColor,
        url: infoUrl,
      },
    } as never);
  }, [infoUrl, config, router, groupId]);

  const returning = isPageReturn(source);

  const routeOpen: LogBusRouteOpenInputs | undefined =
    config && groupId && !returning
      ? { routeId: groupId, routeLabel: config.label, screenType: 'schedule', source: asEntrySource(source) }
      : undefined;
  useOnce(routeOpen?.routeId, () => {
    if (routeOpen) logBusRouteOpen(routeOpen);
  });

  useOnce(returning ? undefined : 'visit', () => {
    useEngagementStore.getState().incrementInjaShuttleVisit();
  });

  const isChips = screenConfig?.serviceSelector === 'chips';
  const [tappedServiceId, setTappedServiceId] = useState<string | null>(null);
  const remembered = useRememberedService(groupId, isChips, tappedServiceId);
  const [activeSection, setActiveSection] = useState<ScheduleSection>('timetable');
  const routeTappedFromBoardingRef = useRef(false);
  const resolved = screenConfig
    ? resolveScheduleService(screenConfig.services, {
        tapped: tappedServiceId,
        param: serviceParam,
        remembered,
        defaultId: screenConfig.defaultServiceId,
      })
    : undefined;
  const currentService = resolved?.service;
  const selectedServiceIndex =
    screenConfig && currentService ? screenConfig.services.indexOf(currentService) : 0;

  const selectService = (serviceId: string) => {
    if (!groupId) return;
    logBusServiceSwitch(groupId, serviceId);
    routeTappedFromBoardingRef.current =
      serviceId !== currentService?.serviceId && activeSection === 'boarding';
    setTappedServiceId(serviceId);
  };

  const shownServiceId = currentService?.serviceId;
  const shownSource = resolved?.source;
  const skipFirstView = useRef(returning);
  const serviceView =
    groupId && shownServiceId && shownSource
      ? { route_id: groupId, service_id: shownServiceId, source: shownSource }
      : undefined;
  useOnce(serviceView && `${serviceView.route_id}|${serviceView.service_id}`, () => {
    if (skipFirstView.current) {
      skipFirstView.current = false;
      return;
    }
    if (serviceView) track('bus_service_view', serviceView);
  });

  const {
    scheduleQuery: { data: schedule, isError: scheduleError, refetch: refetchSchedule },
    refresh,
  } = useScheduleRefresh(currentService);
  const scheduleLoad = useTransitLoadError(
    'bus_schedule',
    currentService?.serviceId,
    scheduleError && !schedule,
    refetchSchedule,
  );

  const now = useNow(30_000);

  const scheduleDays = schedule?.days;
  const serverSelectedDate = schedule?.selectedDate;
  const weeks = useMemo(() => {
    if (!scheduleDays?.length) return [];
    return groupDaysByWeek(scheduleDays, t, tpl);
  }, [scheduleDays, t, tpl]);

  const [currentWeekIndex, setCurrentWeekIndex] = useState(0);
  const [selectedDayInWeekIndex, setSelectedDayInWeekIndex] = useState(0);

  const syncKey = [
    currentService?.endpoint ?? '',
    serverSelectedDate ?? '',
    dateParam ?? '',
    scheduleDays?.map((d) => d.date).join(',') ?? '',
  ].join('|');
  const [syncedKey, setSyncedKey] = useState<string | null>(null);
  if (syncedKey !== syncKey) {
    setSyncedKey(syncKey);
    if (scheduleDays?.length && weeks.length > 0) {
      const flatIndex = toInitialDayIndex(scheduleDays, serverSelectedDate, dateParam);
      const { weekIndex, dayInWeekIndex } = findWeekAndDayIndex(weeks, flatIndex);
      setCurrentWeekIndex(weekIndex);
      setSelectedDayInWeekIndex(dayInWeekIndex);
    }
  }

  const currentWeek = weeks[currentWeekIndex];
  const selectedDayIndex = currentWeek
    ? currentWeek.startIndex + selectedDayInWeekIndex
    : 0;
  const selectedDay = schedule?.days[selectedDayIndex];
  const todayDate = kstDate(now);
  const isToday = selectedDay?.date === todayDate;

  const dayView = useMemo(() => toDayView(selectedDay), [selectedDay]);
  const bannerNotice = dayView.notices[0];

  const nextBus = useMemo(() => {
    if (dayView.body.kind !== 'runs' || !dayView.body.isRunning) return undefined;
    return getNextBus(dayView.body.entries, isToday, currentService?.stopSequences, now);
  }, [dayView, isToday, currentService, now]);

  const openStation: OnStationPress = (stationId, from) => {
    const params = { groupId, ...(currentService && { serviceId: currentService.serviceId }) };
    openMapPlace({ kind: 'subway_station', placeId: stationId }, from, { href: '/bus/schedule', params });
  };

  return {
    config,
    configLoading,
    configFailed,
    configLoad,
    screenConfig,
    infoUrl,
    handleInfoPress,
    isChips,
    currentService,
    selectedServiceIndex,
    selectService,
    activeSection,
    setActiveSection,
    routeTappedFromBoardingRef,
    schedule,
    scheduleError,
    refetchSchedule,
    refresh,
    scheduleLoad,
    now,
    currentWeek,
    selectedDayInWeekIndex,
    setSelectedDayInWeekIndex,
    selectedDay,
    dayView,
    isToday,
    bannerNotice,
    nextBus,
    openStation,
  };
}
