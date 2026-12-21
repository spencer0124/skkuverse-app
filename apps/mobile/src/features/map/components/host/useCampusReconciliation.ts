import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { Camera } from '@mj-studio/react-native-naver-map';
import type { Campus } from '@skkuverse/shared';
import { logCampusContentSelect, logCampusSwitch } from '@/platform/analytics';
import { devLog } from '@/platform/dev-log';
import { toCampusCamera, toRestoreCamera } from '../../camera-targets.rules';
import {
  decideCameraIdle,
  decideRestore,
  type CameraRequest,
  type CameraRequestEvent,
  type CameraRequestKind,
} from '../../camera-request.rules';
import { cameraSnapshotOf } from '../../camera-move.rules';
import { resolveCampusSuggestion } from '../../campus-proximity.rules';
import { cameraOnReveal, type MapTaskAction, type SeenTop } from '../../map-task.rules';
import type { MapCameraDefaults, MapChipCamera, MapConfig, MapTabId } from '../../map-config.types';
import type { MapTaskState } from '../../sheet-stack.types';
import { useStableHandler } from './useStableHandler';

interface UseCampusReconciliationInputs {
  campusSuggestions: boolean;
  mapConfig: MapConfig | null;
  selectedCampus: Campus;
  setSelectedCampus: (campus: Campus) => void;
  silenceSuggestions: () => void;
  suggestionsSilenced: boolean;
  activeTab: MapTabId;
  activeTask: MapTaskState;
  mapTask: MapTaskState;
  dispatchTask: (tab: MapTabId, action: MapTaskAction) => void;
  cameraDefaults: MapCameraDefaults;
  moveTo: (target: MapChipCamera, options: { request: CameraRequestKind | null }) => void;
  awaitingExplicitCameraResult: RefObject<CameraRequest | null>;
  applyCameraRequest: (event: CameraRequestEvent) => void;
  trackingMode: string;
  cycleMode: () => Promise<boolean>;
}

export function useCampusReconciliation({
  campusSuggestions,
  mapConfig,
  selectedCampus,
  setSelectedCampus,
  silenceSuggestions,
  suggestionsSilenced,
  activeTab,
  activeTask,
  mapTask,
  dispatchTask,
  cameraDefaults,
  moveTo,
  awaitingExplicitCameraResult,
  applyCameraRequest,
  trackingMode,
  cycleMode,
}: UseCampusReconciliationInputs) {
  const suggestionAt = useCallback(
    (latitude: number, longitude: number) =>
      campusSuggestions && mapConfig
        ? resolveCampusSuggestion({
            cameraLat: latitude,
            cameraLng: longitude,
            campuses: mapConfig.campuses,
            selectedCampus,
          })
        : null,
    [campusSuggestions, mapConfig, selectedCampus],
  );

  const seenTop = useRef<SeenTop | null>(null);
  useEffect(() => {
    const { seen, restore } = cameraOnReveal(seenTop.current, activeTab, activeTask);
    seenTop.current = seen;
    if (!restore) return;
    const decision = decideRestore({
      tab: activeTab,
      resolved: suggestionAt(restore.latitude, restore.longitude),
      request: awaitingExplicitCameraResult.current,
      now: Date.now(),
    });
    if (decision.kind === 'move') moveTo(toRestoreCamera(restore), { request: decision.request });
  }, [activeTab, activeTask, moveTo, suggestionAt, awaitingExplicitCameraResult]);

  const focusCampus = useCallback(
    (campusId: Campus, durationMs: number = cameraDefaults.campusFocus.durationMs) => {
      const campus = mapConfig?.campuses.find((c) => c.id === campusId);
      if (!campus) return;
      devLog('map.focusCampus', { campusId, durationMs });
      moveTo(toCampusCamera(campus, durationMs), { request: null });
    },
    [mapConfig, moveTo, cameraDefaults],
  );

  const cameraOnCampus = useRef<Campus | null>(null);
  const selectCampus = useCallback(
    (campus: Campus, camera: 'alreadyThere' | 'focus') => {
      cameraOnCampus.current = camera === 'alreadyThere' ? campus : null;
      setSelectedCampus(campus);
      logCampusSwitch(campus);
    },
    [setSelectedCampus],
  );

  useEffect(() => {
    const cameraThere = cameraOnCampus.current === selectedCampus;
    cameraOnCampus.current = null;
    if (!cameraThere) focusCampus(selectedCampus);
  }, [selectedCampus, focusCampus]);

  const suggestion = activeTab === 'map' ? mapTask.suggestion : null;

  const handleCameraIdle = useStableHandler(
    (camera: Camera) => {
      const snapshot = cameraSnapshotOf(camera);
      if (snapshot) dispatchTask(activeTab, { type: 'rememberCamera', camera: snapshot });
      if (!mapConfig) return;
      const { decision, pending } = decideCameraIdle({
        tab: activeTab,
        resolved: suggestionAt(camera.latitude, camera.longitude),
        request: awaitingExplicitCameraResult.current,
        now: Date.now(),
        silenced: suggestionsSilenced,
        dismissedKey: mapTask.dismissedSuggestion,
      });
      applyCameraRequest({ type: 'settle', pending });

      switch (decision.kind) {
        case 'agree':
          dispatchTask('map', { type: 'resetSuggestion' });
          return;
        case 'switch':
          selectCampus(decision.campus, 'alreadyThere');
          dispatchTask('map', { type: 'suggest', suggestion: null });
          return;
        case 'show':
          dispatchTask('map', { type: 'suggest', suggestion: decision.suggestion });
          return;
        case 'none':
          return;
      }
    },
  );

  const handleSuggestionAccept = useCallback(() => {
    if (!suggestion) return;
    const { campus, variant } = suggestion;
    logCampusContentSelect({ content_type: 'campus_suggestion', item_id: `${variant}:accept` });
    dispatchTask('map', { type: 'resetSuggestion' });

    if (campus !== selectedCampus) {
      selectCampus(campus, variant === 'switch' ? 'alreadyThere' : 'focus');
      return;
    }
    focusCampus(campus);
  }, [suggestion, selectedCampus, selectCampus, focusCampus, dispatchTask]);

  const handleLocatePress = useCallback(async () => {
    logCampusContentSelect({ content_type: 'locate_button', item_id: `from:${trackingMode}` });
    applyCameraRequest({ type: 'raise', kind: 'locate', at: Date.now() });
    const activated = await cycleMode();
    if (!activated) applyCameraRequest({ type: 'cancel' });
  }, [cycleMode, trackingMode, applyCameraRequest]);

  const handleSuggestionDismiss = useCallback(() => {
    if (!suggestion) return;
    logCampusContentSelect({ content_type: 'campus_suggestion', item_id: `${suggestion.variant}:dismiss` });
    dispatchTask('map', { type: 'dismissSuggestion' });
  }, [suggestion, dispatchTask]);

  const suggestionKey = suggestion ? `${suggestion.campus}:${suggestion.variant}` : null;

  const suggestionVariant = suggestion?.variant;
  useEffect(() => {
    if (suggestionKey && suggestionVariant) {
      logCampusContentSelect({ content_type: 'campus_suggestion', item_id: `${suggestionVariant}:shown` });
    }
  }, [suggestionKey, suggestionVariant]);

  const handleCampusPick = useCallback(
    (campusId: Campus) => {
      silenceSuggestions();
      applyCameraRequest({ type: 'cancel' });
      dispatchTask('map', { type: 'suggest', suggestion: null });
      if (campusId === selectedCampus) {
        focusCampus(campusId);
        return;
      }
      selectCampus(campusId, 'focus');
    },
    [selectedCampus, selectCampus, silenceSuggestions, focusCampus, dispatchTask, applyCameraRequest],
  );

  return {
    focusCampus,
    selectCampus,
    suggestion,
    handleCameraIdle,
    handleSuggestionAccept,
    handleSuggestionDismiss,
    handleLocatePress,
    handleCampusPick,
  };
}
