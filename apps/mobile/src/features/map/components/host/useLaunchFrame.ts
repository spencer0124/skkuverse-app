import { useEffect, useRef, type RefObject } from 'react';
import type { Campus } from '@skkuverse/shared';
import type { CameraRequestEvent, CameraRequestKind } from '../../camera-request.rules';
import type { MapPadding } from '../../camera-move.rules';
import { campusToFollowAtLaunch, launchCameraOf, launchFrameStep } from '../../launch-camera.rules';
import { topEntry } from '../../map-task.rules';
import type { MapChipCamera, MapConfig, MapTabId } from '../../map-config.types';
import type { MapTaskState } from '../../sheet-stack.types';
import { useLaunchCamera } from '../../useLaunchCamera';
import type { FedPlaces } from '../../map-host.types';

interface UseLaunchFrameInputs {
  launchAtUser: boolean;
  visibleMapKnown: boolean;
  mapConfig: MapConfig | null;
  fedPlaces: FedPlaces;
  mapPadding: MapPadding | undefined;
  activeTab: MapTabId;
  activeTask: MapTaskState;
  selectedCampus: Campus;
  selectCampus: (campus: Campus, camera: 'alreadyThere' | 'focus') => void;
  cameraTaken: RefObject<boolean>;
  moveTo: (target: MapChipCamera, options: { request: CameraRequestKind | null }) => void;
  focusCampus: (campusId: Campus, durationMs?: number) => void;
  showUserLocation: () => void;
  applyCameraRequest: (event: CameraRequestEvent) => void;
}

export function useLaunchFrame({
  launchAtUser,
  visibleMapKnown,
  mapConfig,
  fedPlaces,
  mapPadding,
  activeTab,
  activeTask,
  selectedCampus,
  selectCampus,
  cameraTaken,
  moveTo,
  focusCampus,
  showUserLocation,
  applyCameraRequest,
}: UseLaunchFrameInputs): void {
  const launch = useLaunchCamera({
    enabled: launchAtUser,
    campuses: mapConfig?.campuses ?? null,
    stops: fedPlaces.bus_stop,
    stations: fedPlaces.subway_station,
  });

  const framedVisibleMap = useRef(false);
  useEffect(() => {
    const step = launchFrameStep(framedVisibleMap.current, {
      visibleMapKnown,
      launch,
      campuses: mapConfig?.campuses ?? null,
      cameraTaken: topEntry(activeTask) !== null || cameraTaken.current,
    });
    if (step.kind === 'wait' || step.kind === 'done') return;
    framedVisibleMap.current = true;
    if (step.kind === 'leave') return;
    if (step.launch.kind === 'user') {
      const follow = campusToFollowAtLaunch(step.launch, selectedCampus);
      if (follow) selectCampus(follow, 'alreadyThere');
      moveTo(launchCameraOf(step.launch, step.campuses, selectedCampus), { request: 'launch' });
      showUserLocation();
      return;
    }
    focusCampus(selectedCampus, 0);
  }, [
    visibleMapKnown,
    launch,
    mapConfig,
    activeTask,
    moveTo,
    showUserLocation,
    focusCampus,
    selectedCampus,
    selectCampus,
    cameraTaken,
  ]);

  const appliedPadding = useRef<MapPadding | undefined>(undefined);
  useEffect(() => {
    const previous = appliedPadding.current;
    appliedPadding.current = mapPadding;
    if (previous === undefined || mapPadding === undefined || previous === mapPadding) return;
    applyCameraRequest({ type: 'padding', tab: activeTab, top: topEntry(activeTask), at: Date.now() });
  }, [mapPadding, activeTab, activeTask, applyCameraRequest]);
}
