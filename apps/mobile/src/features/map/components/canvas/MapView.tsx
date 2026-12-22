import { forwardRef, useState } from 'react';
import {
  NaverMapView,
  type Camera,
  type LocationTrackingMode,
  type NaverMapViewRef,
} from '@mj-studio/react-native-naver-map';
import {
  Platform,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ColorSchemeProvider } from '@skkuverse/sds';
import type { MapPadding } from '../../camera-move.rules';
import type { MapConfig } from '../../map-config.types';
import { useAppLanguage } from '../../useAppLanguage';
import { MIN_CAMERA_ZOOM } from '../../camera.constants';
import { toInitialCamera } from '../../camera-targets.rules';
import type { Campus } from '@skkuverse/shared';

interface MapViewProps {
  mapConfig: MapConfig;
  selectedCampus: Campus;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  mapPadding?: MapPadding;
  onTapMap?: () => void;
  onOptionChanged?: (params: { locationTrackingMode: LocationTrackingMode }) => void;
  onInitialized?: () => void;
  onCameraChanged?: (params: Camera) => void;
  onCameraIdle?: (params: Camera) => void;
  camera?: Camera;
  scrollLocked: boolean;
  hiddenFromScreenReader?: boolean;
  onTouchStart?: (e: GestureResponderEvent) => void;
  onTouchMove?: (e: GestureResponderEvent) => void;
  onTouchEnd?: (e: GestureResponderEvent) => void;
  onTouchCancel?: (e: GestureResponderEvent) => void;
}

/**
 * iOS applies every field of the stub the library sends with no overlay, zeroing the anchors
 * (mym0404/react-native-naver-map#172, fixed only for a passed overlay). The native side re-applies all of it,
 * `isVisible` included, on any change by value.
 */
const IOS_LOCATION_OVERLAY = {
  anchor: { x: 0.5, y: 0.5 },
  subAnchor: { x: 0.5, y: 1 },
  circleOutlineWidth: 0,
};

const LOGO_OFF_SCREEN = { bottom: -1000, right: -1000 } as const;

const LAYER_GROUPS = {
  BUILDING: true,
  TRANSIT: true,
  BICYCLE: false,
  CADASTRAL: false,
  MOUNTAIN: false,
  TRAFFIC: false,
} as const;

export const MapView = forwardRef<NaverMapViewRef, MapViewProps>(
  function MapView(
    {
      mapConfig,
      selectedCampus,
      style,
      children,
      mapPadding,
      onTapMap,
      onOptionChanged,
      onInitialized,
      onCameraChanged,
      onCameraIdle,
      camera,
      scrollLocked,
      hiddenFromScreenReader = false,
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel,
    },
    ref,
  ) {
    const lang = useAppLanguage();
    const [initialCamera] = useState(
      // A new view applies `initialCamera` after `camera`, so a view mounted again opens at the last order.
      () => camera ?? toInitialCamera(mapConfig.campuses, selectedCampus),
    );

    return (
      <NaverMapView
        ref={ref}
        style={style}
        initialCamera={initialCamera}
        isShowZoomControls={false}
        isShowScaleBar={false}
        isShowCompass={false}
        logoAlign="BottomRight"
        // The legal notice and open-source licence are reached from elsewhere in the app (owner, 2026-12-22).
        logoMargin={LOGO_OFF_SCREEN}
        isScrollGesturesEnabled={!scrollLocked}
        locationOverlay={Platform.OS === 'ios' ? IOS_LOCATION_OVERLAY : undefined}
        isExtentBoundedInKorea
        minZoom={MIN_CAMERA_ZOOM}
        {...(mapPadding && { mapPadding })}
        mapType="Basic"
        locale={lang}
        layerGroups={LAYER_GROUPS}
        {...(mapConfig.naver.styleId && {
          customStyleId: mapConfig.naver.styleId,
        })}
        onTapMap={onTapMap}
        onOptionChanged={onOptionChanged}
        onInitialized={onInitialized}
        onCameraChanged={onCameraChanged}
        onCameraIdle={onCameraIdle}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
        {...(camera && { camera })}
        {...(hiddenFromScreenReader && {
          accessibilityElementsHidden: true,
          importantForAccessibility: 'no-hide-descendants' as const,
        })}
      >
        <ColorSchemeProvider colorMode="light-only">{children}</ColorSchemeProvider>
      </NaverMapView>
    );
  },
);

export type { NaverMapViewRef };
