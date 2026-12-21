import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import type { Camera, NaverMapViewRef } from '@mj-studio/react-native-naver-map';
import { useSharedValue } from 'react-native-reanimated';
import type { LatLng } from '@skkuverse/shared';
import { devLog } from '@/platform/dev-log';
import { toPointCamera } from '../../camera-targets.rules';
import {
  reduceCameraRequest,
  type CameraRequest,
  type CameraRequestEvent,
  type CameraRequestKind,
} from '../../camera-request.rules';
import { boundsForPadding, distinctCommand, frameOf, moveCamera, type MapPadding } from '../../camera-move.rules';
import { DEFAULT_CAMERA_DEFAULTS } from '../../map.constants';
import type { MapChipCamera, MapConfig, MapTabId } from '../../map-config.types';
import type { MapTaskState } from '../../sheet-stack.types';
import { topEntry, type MapTaskAction } from '../../map-task.rules';
import { heldFrameStep, holdsFrame, type HeldSheetFrame } from '../../sheet-frame.rules';
import { stopMarkerShapeAt, type StopMarkerShape } from '../canvas/task-marker.rules';
import { useLatest } from './useLatest';
import { useStableHandler } from './useStableHandler';

export type FitSpace = { band: MapPadding; padding: MapPadding; size: { width: number; height: number } };

interface UseCameraDriverInputs {
  mapRef: React.RefObject<NaverMapViewRef | null>;
  mapConfig: MapConfig | null;
  activeTab: MapTabId;
  activeTask: MapTaskState;
  visibleMapReady: boolean;
  dispatchTask: (tab: MapTabId, action: MapTaskAction) => void;
  mapTouchHandlers: Record<'onTouchStart' | 'onTouchMove' | 'onTouchEnd' | 'onTouchCancel', (e: GestureResponderEvent) => void>;
  fitSpace: React.RefObject<FitSpace | null>;
}

export function useCameraDriver({
  mapRef,
  mapConfig,
  activeTab,
  activeTask,
  visibleMapReady,
  dispatchTask,
  mapTouchHandlers,
  fitSpace,
}: UseCameraDriverInputs) {
  const bearing = useSharedValue(0);

  const lastCamera = useRef<Camera | null>(null);

  /**
   * `animateCameraTo` has no bearing, so the bearing is reachable only through the `camera` prop, and the native
   * side applies that prop only when it differs by value.
   */
  const [cameraCommand, setCameraCommand] = useState<Camera | undefined>(undefined);
  const commandCamera = useCallback((next: Camera) => {
    setCameraCommand((prev) => distinctCommand(prev, next));
  }, []);

  const handleCameraChanged = useCallback(
    (params: Camera) => {
      bearing.set(params.bearing ?? 0);
      lastCamera.current = params;
    },
    [bearing],
  );

  const getCurrentCamera = useCallback(() => lastCamera.current, []);

  const resetNorth = useCallback(() => {
    const cam = lastCamera.current;
    if (!cam) return;
    commandCamera({ ...cam, bearing: 0 });
  }, [commandCamera]);

  const [stopShape, setStopShape] = useState<StopMarkerShape>('pin');
  const handleCameraChangedWithStops = useCallback(
    (params: Camera) => {
      handleCameraChanged(params);
      if (params.zoom !== undefined) setStopShape(stopMarkerShapeAt(params.zoom));
    },
    [handleCameraChanged],
  );

  const cameraTaken = useRef(false);

  const touchHandlers = useMemo(
    () => ({
      ...mapTouchHandlers,
      onTouchStart: (e: GestureResponderEvent) => {
        cameraTaken.current = true;
        mapTouchHandlers.onTouchStart(e);
      },
    }),
    [mapTouchHandlers],
  );

  const cameraDefaults = mapConfig?.cameraDefaults ?? DEFAULT_CAMERA_DEFAULTS;

  const awaitingExplicitCameraResult = useRef<CameraRequest | null>(null);

  const applyCameraRequest = useCallback((event: CameraRequestEvent) => {
    awaitingExplicitCameraResult.current = reduceCameraRequest(awaitingExplicitCameraResult.current, event);
  }, []);

  const markFramed = useStableHandler(() => dispatchTask(activeTab, { type: 'framed' }));

  const activeTop = topEntry(activeTask)?.id ?? null;
  const frameOwnerRef = useLatest({ tab: activeTab, top: activeTop, visibleMapReady });
  const heldFrame = useRef<HeldSheetFrame | null>(null);

  const moveTo = useCallback(
    (target: MapChipCamera, { request }: { request: CameraRequestKind | null }) => {
      const { tab, top, visibleMapReady: ready } = frameOwnerRef.current;
      if (holdsFrame(request, ready)) {
        heldFrame.current = { tab, top, kind: 'move', target };
        return;
      }
      if (request === 'sheet') heldFrame.current = null;
      if (request) {
        applyCameraRequest({ type: 'raise', kind: request, at: Date.now() });
        cameraTaken.current = true;
      }
      if (request === 'sheet') markFramed();
      moveCamera(target, {
        attitude: (mapRef.current ? getCurrentCamera() : null) ?? 'unknown',
        animate: (arg) => mapRef.current?.animateCameraTo(arg),
        command: commandCamera,
      });
    },
    [commandCamera, getCurrentCamera, markFramed, applyCameraRequest, mapRef, frameOwnerRef],
  );

  const fitBounds = useCallback(
    (points: readonly (LatLng | null)[], { request }: { request: CameraRequestKind | null }) => {
      const { tab, top, visibleMapReady: ready } = frameOwnerRef.current;
      if (holdsFrame(request, ready)) {
        heldFrame.current = { tab, top, kind: 'fit', points };
        return;
      }
      if (request === 'sheet') heldFrame.current = null;
      const frame = frameOf(points);
      if (!frame) return;
      if (frame.kind === 'point') {
        moveTo(toPointCamera(frame, cameraDefaults.markerFocus), { request });
        return;
      }
      if (request) {
        applyCameraRequest({ type: 'raise', kind: request, at: Date.now() });
        cameraTaken.current = true;
      }
      if (request === 'sheet') markFramed();
      if (pendingFit.current !== null) cancelAnimationFrame(pendingFit.current);
      devLog('map.fitBounds', { request });
      pendingFit.current = requestAnimationFrame(() => {
        pendingFit.current = null;
        const space = fitSpace.current;
        const { sw, ne } = space ? boundsForPadding(frame, space) : frame;
        mapRef.current?.animateCameraWithTwoCoords({
          coord1: { latitude: sw.lat, longitude: sw.lng },
          coord2: { latitude: ne.lat, longitude: ne.lng },
          duration: 0,
        });
      });
    },
    [moveTo, cameraDefaults, markFramed, applyCameraRequest, mapRef, fitSpace, frameOwnerRef],
  );

  useEffect(() => {
    const held = heldFrame.current;
    if (!held) return;
    const step = heldFrameStep(held, { tab: activeTab, top: activeTop, visibleMapReady });
    if (step === 'keep') return;
    heldFrame.current = null;
    if (step === 'drop') return;
    if (held.kind === 'move') moveTo(held.target, { request: 'sheet' });
    else fitBounds(held.points, { request: 'sheet' });
  }, [activeTab, activeTop, visibleMapReady, moveTo, fitBounds]);

  const holdCamera = useCallback(() => {
    if (lastCamera.current) commandCamera(lastCamera.current);
  }, [commandCamera]);

  const pendingFit = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (pendingFit.current !== null) cancelAnimationFrame(pendingFit.current);
    },
    [],
  );

  return {
    bearing,
    cameraCommand,
    handleCameraChanged: handleCameraChangedWithStops,
    stopShape,
    resetNorth,
    cameraTaken,
    touchHandlers,
    cameraDefaults,
    awaitingExplicitCameraResult,
    applyCameraRequest,
    moveTo,
    fitBounds,
    holdCamera,
  };
}
