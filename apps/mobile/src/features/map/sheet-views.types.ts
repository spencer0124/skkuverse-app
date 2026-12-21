import type { ComponentType, ReactNode, RefObject } from 'react';
import type { ScrollEventsHandlersHookType } from '@gorhom/bottom-sheet';
import type { SharedValue } from 'react-native-reanimated';
import type { TranslationKey } from '@skkuverse/shared';
import type { EntrySource } from '@/platform/analytics.rules';
import type { SheetRef } from '@skkuverse/sds';
import type { MapTabId } from './map-config.types';
import type { MapDetent } from './sheet-detents.constants';
import type { DetentPresentation, MapSheetProfileName } from './sheet-stack.constants';
import type { MapSheetEntryOf, MapSheetKind, MapSheetRequestOf } from './sheet-stack.types';

export interface MapSheetViewProps<K extends MapSheetKind> {
  tab: MapTabId;
  entry: MapSheetEntryOf<K>;
  fallback: ReactNode;
  presentation: DetentPresentation;
  sheet: {
    lowerToReveal: () => void;
    raiseToPage: () => void;
    dismiss: () => void;
    dismissAction: 'back' | 'close' | 'return';
    pageProgress: SharedValue<number>;
    bodyReveal: SharedValue<number>;
    scrollEvents: ScrollEventsHandlersHookType;
    /** gorhom locks the list below the top detent. */
    holdListAt: (y: number) => void;
  };
}

export interface MapSheetCardProps<K extends MapSheetKind> {
  tab: MapTabId;
  entry: MapSheetEntryOf<K>;
  sheetRef: RefObject<SheetRef | null>;
  bottomGap: number | null;
  onDismiss: () => void;
  onGone: () => void;
  onNavigateAway: () => void;
}

export interface MapSheetTrackingProps<K extends MapSheetKind> {
  tab: MapTabId;
  entry: MapSheetEntryOf<K>;
}

export interface MapSheetPlace {
  placeId: string;
  source: EntrySource;
  line?: { groupId: string; stationIndex: number };
}

interface MapSheetKindDef<K extends MapSheetKind> {
  keyOf(request: MapSheetRequestOf<K>): string;
  fromPlace?(place: MapSheetPlace): MapSheetRequestOf<K> | null;
  layersFromFeed?: boolean;
  Tracking: ComponentType<MapSheetTrackingProps<K>> | 'self';
}

type SwapPresentation<K extends MapSheetKind> = {
  presentation: 'swap';
  profile: MapSheetProfileName;
  openingOf?(request: MapSheetRequestOf<K>): MapDetent;
  label: TranslationKey;
};

type OverPresentation = { presentation: 'over' };

export type SheetPresentation = SwapPresentation<MapSheetKind> | OverPresentation;

export type MapSheetViewDef<K extends MapSheetKind> = MapSheetKindDef<K> &
  (
    | (SwapPresentation<K> & { View: ComponentType<MapSheetViewProps<K>> })
    | (OverPresentation & { View: ComponentType<MapSheetCardProps<K>> })
  );

export type MapSheetViewTable = { readonly [K in MapSheetKind]: MapSheetViewDef<K> };
