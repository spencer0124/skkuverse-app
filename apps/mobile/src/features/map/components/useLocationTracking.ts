import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, type GestureResponderEvent } from 'react-native';
import { getForegroundLocationPermission, requestForegroundLocationPermission } from '@/platform/location';
import type { LocationTrackingMode, NaverMapViewRef } from '@mj-studio/react-native-naver-map';
import { useT } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { NO_PINCH, stepPinchLock } from '../pinch-lock.rules';
import { markHandoff, openAppSettings } from '@/platform/handoff';

type LocationPermission = 'unchecked' | 'granted' | 'denied';

const permissionOf = (granted: boolean): LocationPermission => (granted ? 'granted' : 'denied');

export function isTracking(mode: LocationTrackingMode): boolean {
  return mode !== 'None';
}

export function isFacing(mode: LocationTrackingMode): boolean {
  return mode === 'Face';
}

export function useLocationTracking(mapRef: React.RefObject<NaverMapViewRef | null>) {
  const { t } = useT();

  const [mode, setMode] = useState<LocationTrackingMode>('None');

  const pinch = useRef(NO_PINCH);
  const [scrollLocked, setScrollLocked] = useState(false);

  const requesting = useRef(false);

  const [locationPermission, setLocationPermission] = useState<LocationPermission>('unchecked');

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      getForegroundLocationPermission()
        .then((r) => {
          if (!cancelled) setLocationPermission(permissionOf(r.granted));
        })
        .catch((e) => logHandledError('useLocationTracking/checkPermission', e));
    };
    check();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') check();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, []);

  const handleOptionChanged = useCallback(
    (params: { locationTrackingMode: LocationTrackingMode }) => {
      setMode(params.locationTrackingMode);
    },
    [],
  );

  const mapTouchHandlers = useMemo(() => {
    const following = mode === 'Follow' || mode === 'Face';
    const onTouch = (e: GestureResponderEvent) => {
      const next = stepPinchLock(pinch.current, e.nativeEvent.touches.length, following);
      if (next === pinch.current) return;
      pinch.current = next;
      setScrollLocked(next.locked);
    };
    return {
      onTouchStart: onTouch,
      onTouchMove: onTouch,
      onTouchEnd: onTouch,
      onTouchCancel: onTouch,
    };
  }, [mode]);

  const ensurePermission = useCallback(async (): Promise<boolean> => {
    if (requesting.current) return false;
    requesting.current = true;
    try {
      const current = await getForegroundLocationPermission();
      setLocationPermission(permissionOf(current.granted));
      if (current.granted) return true;

      if (current.canAskAgain) {
        markHandoff('permission');
        const asked = await requestForegroundLocationPermission();
        setLocationPermission(permissionOf(asked.granted));
        return asked.granted;
      }

      Alert.alert(t('map.permission.deniedTitle'), t('map.permission.deniedBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('map.permission.openSettings'),
          onPress: () => {
            openAppSettings().catch((e) =>
              logHandledError('useLocationTracking/openSettings', e),
            );
          },
        },
      ]);
      return false;
    } catch (e) {
      logHandledError('useLocationTracking/ensurePermission', e);
      return false;
    } finally {
      requesting.current = false;
    }
  }, [t]);

  const cycleMode = useCallback(async (): Promise<boolean> => {
    const next: LocationTrackingMode = mode === 'Follow' ? 'Face' : 'Follow';

    if (mode !== 'Follow' && mode !== 'Face') {
      const ok = await ensurePermission();
      if (!ok) return false;
    }

    mapRef.current?.setLocationTrackingMode(next);
    setMode(next);
    return true;
  }, [mode, ensurePermission, mapRef]);

  const heldMode = useRef<LocationTrackingMode>('None');
  const holdTrackingMode = useCallback(() => {
    heldMode.current = mode;
  }, [mode]);
  const handleMapInitialized = useCallback(() => {
    if (isTracking(heldMode.current)) mapRef.current?.setLocationTrackingMode(heldMode.current);
    heldMode.current = 'None';
  }, [mapRef]);

  const showUserLocation = useCallback(() => {
    mapRef.current?.setLocationTrackingMode('NoFollow');
    setMode('NoFollow');
  }, [mapRef]);
  return {
    mode,
    scrollLocked,
    mapTouchHandlers,
    locationPermission,
    requestPermission: ensurePermission,
    handleOptionChanged,
    handleMapInitialized,
    holdTrackingMode,
    cycleMode,
    showUserLocation,
  };
}
