import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode, type RefObject } from 'react';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useT } from '@skkuverse/shared';
import {
  SHEET_DETENT_PERCENT,
  Sheet,
  SheetScrollEventsContext,
  sheetPageRamp,
  type SheetPosition,
  type SheetRef,
} from '@skkuverse/sds';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarInsetContext, useTabBarInset } from '@/components/useTabBarInset';
import { useScreenReader } from '@/platform/useScreenReader';
import {
  SheetDrivesBarContext,
  SheetListHoldContext,
  useSheetDrivesBar,
  useSheetScrollEvents,
} from './components/useSheetDrivesBar';
import { useSheetStack } from './components/useSheetStack';
import { dismissAction } from './map-task.rules';
import { closeSheet } from './map.service';
import type { MapTabId } from './map-config.types';
import type { MapSheetEntry, MapSheetKind } from './sheet-stack.types';
import type { MapSheetViewDef, MapSheetViewTable } from './sheet-views.types';
import { LOCATE_PARK, REVEAL, type MapDetent } from './sheet-detents.constants';
import {
  bodyRevealAt,
  openingLevel,
  parkTopOf,
  stopsOf,
  type DetentMeasure,
  type MapSheetStops,
  type RootSheet,
} from './sheet-detents.rules';
import { MAP_SHEET_PROFILES, type MapRootProfileName, type MapSheetProfile } from './sheet-stack.constants';
import { bodyLabelOf, coversTabBarOf, presentationAt, toSheetStackLayout, topProfile } from './sheet-stack.rules';
import { useMapLayout } from './useMapLayout';
import { useMapRegistry } from './useMapRegistry';
import { useMapTask } from './useMapTask';

interface MapSheetStackProps {
  tab: MapTabId;
  root: {
    body: ReactNode;
    profile: MapRootProfileName;
    label: string;
    onDetent?: (detent: MapDetent) => void;
    legacyPosition?: SheetPosition;
  };
}

function viewFor(views: Partial<MapSheetViewTable>, entry: MapSheetEntry): MapSheetViewDef<MapSheetKind> | undefined {
  return views[entry.request.kind] as MapSheetViewDef<MapSheetKind> | undefined;
}

function useInlineStops(
  profile: MapSheetProfile | null,
  root: RootSheet,
  table: DetentMeasure,
  labels: Readonly<Record<MapDetent, string>>,
): MapSheetStops {
  return useMemo(() => stopsOf(profile, root, table, labels), [profile, root, table, labels]);
}

function useRootSheet(profile: MapRootProfileName, legacyPosition: SheetPosition | undefined): RootSheet {
  return useMemo(() => ({ profile: MAP_SHEET_PROFILES[profile], legacyPosition: legacyPosition ?? null }), [profile, legacyPosition]);
}

export function MapSheetStack({ tab, root }: MapSheetStackProps) {
  const registry = useMapRegistry();
  const hostLayout = useMapLayout();

  const cardRefs = useMemo(() => {
    const refs = new Map<MapSheetKind, RefObject<SheetRef | null>>();
    for (const kind of Object.keys(registry.views) as MapSheetKind[]) refs.set(kind, { current: null });
    return refs;
  }, [registry.views]);

  const { task } = useMapTask(tab);
  const layout = toSheetStackLayout(task, registry.views);
  const { bodies, cards } = layout;
  const profile = topProfile(layout, registry.views);
  const rootSheet = useRootSheet(root.profile, root.legacyPosition);
  const { t } = useT();
  const levelLabels = useMemo(
    () => ({
      min: t('map.sheet.a11y.detent.min'),
      mid: t('map.sheet.a11y.detent.mid'),
      max: t('map.sheet.a11y.detent.max'),
      page: t('map.sheet.a11y.detent.page'),
    }),
    [t],
  );
  const table = hostLayout.detentMeasure[tab];
  const stops = useInlineStops(profile, rootSheet, table, levelLabels);
  const rootStops = useInlineStops(null, rootSheet, table, levelLabels);

  const {
    sheetRef,
    sheetIndex,
    handleSheetChange,
    handleSheetClose,
    presentOverSheet,
    onCardDismiss,
    onCardGone,
    onNavigateAway,
    snapTo,
  } = useSheetStack(tab, stops, cardRefs, root.onDetent);
  const screenReader = useScreenReader();
  const dismissWord = dismissAction(task);
  const { pageIndex, bodyReveal: revealTable, barIndex } = stops;
  const pageProgress = useDerivedValue(
    () => (pageIndex < 0 ? 0 : sheetPageRamp(sheetIndex.get(), pageIndex)),
    [pageIndex],
  );
  const bodyReveal = useDerivedValue(() => bodyRevealAt(sheetIndex.get(), revealTable), [revealTable]);
  const drivesBar = useSheetDrivesBar(sheetIndex, barIndex);
  const listHold = useSharedValue<number | null>(null);
  const topBody = bodies.at(-1);
  const presentation = presentationAt(profile, topBody?.detent ?? profile?.opening ?? 'min');
  const sheet = useMemo(
    () => ({
      lowerToReveal: () => snapTo(openingLevel(REVEAL, stops, screenReader)),
      raiseToPage: () => snapTo('page'),
      dismiss: () => closeSheet(tab, { kind: 'close' }),
      dismissAction: dismissWord,
      pageProgress,
      bodyReveal,
      scrollEvents: useSheetScrollEvents,
      holdListAt: (y: number) => listHold.set(y),
    }),
    [snapTo, stops, screenReader, tab, dismissWord, pageProgress, bodyReveal, listHold],
  );

  const { registerSheetActions } = registry;
  const { lowerToReveal } = sheet;
  useEffect(() => {
    registerSheetActions(tab, { lowerToReveal });
    return () => registerSheetActions(tab, null);
  }, [registerSheetActions, tab, lowerToReveal]);

  const { sheetAnchor } = hostLayout;
  const { publishRootSheet } = registry;
  const anchorTop = parkTopOf(
    rootStops,
    LOCATE_PARK,
    hostLayout.containerHeight,
    SHEET_DETENT_PERCENT,
    hostLayout.floatInset,
  );
  useEffect(() => {
    sheetAnchor[tab].set(anchorTop);
  }, [sheetAnchor, tab, anchorTop]);

  useEffect(() => {
    publishRootSheet(tab, rootSheet);
  }, [publishRootSheet, tab, rootSheet]);

  const bodyLabel = bodyLabelOf(layout, registry.views);
  const label = bodyLabel ? t(bodyLabel) : root.label;
  const accessibility = {
    label,
    detentLabels: { small: t('sheet.a11y.small'), medium: t('sheet.a11y.medium'), large: t('sheet.a11y.large') },
  };

  const [rootShown, setRootShown] = useState(() => bodies.length === 0);
  const coversTabBar = coversTabBarOf(rootShown);
  const { publishCoversTabBar } = registry;
  useEffect(() => {
    publishCoversTabBar(tab, coversTabBar);
  }, [publishCoversTabBar, tab, coversTabBar]);
  useEffect(() => () => publishCoversTabBar(tab, false), [publishCoversTabBar, tab]);
  const homeIndicator = useSafeAreaInsets().bottom;
  const tabBarInset = useTabBarInset();
  const contentBottomInset = coversTabBar ? homeIndicator : tabBarInset;
  const surface = root.legacyPosition && !rootShown ? 'solid' : 'glass';

  let body: ReactNode = <RootBodyPresence onPresence={setRootShown}>{root.body}</RootBodyPresence>;
  for (const entry of bodies) {
    const def = viewFor(registry.views, entry);
    if (def?.presentation !== 'swap') continue;
    body = <def.View key={entry.id} tab={tab} entry={entry} fallback={body} sheet={sheet} presentation={presentation} />;
  }

  return (
    <>
      {task.stack.map((entry) => {
        const Tracking = viewFor(registry.views, entry)?.Tracking;
        return Tracking ? <Tracking key={entry.id} tab={tab} entry={entry} /> : null;
      })}
      <Sheet
        ref={sheetRef}
        presentation="inline"
        position={stops.position}
        surface={surface}
        containerHeight={hostLayout.containerHeight}
        animatedPosition={hostLayout.sheetTop[tab]}
        animatedIndex={sheetIndex}
        onChange={handleSheetChange}
        onClose={handleSheetClose}
        accessibility={accessibility}
      >
        <SheetScrollEventsContext.Provider value={useSheetScrollEvents}>
          <SheetDrivesBarContext.Provider value={drivesBar}>
            <SheetListHoldContext.Provider value={listHold}>
              <TabBarInsetContext.Provider value={contentBottomInset}>{body}</TabBarInsetContext.Provider>
            </SheetListHoldContext.Provider>
          </SheetDrivesBarContext.Provider>
        </SheetScrollEventsContext.Provider>
      </Sheet>
      {cards.map((entry) => {
        const sheetRefOfKind = cardRefs.get(entry.request.kind);
        if (!sheetRefOfKind) return null;
        return (
          <OverCard
            key={entry.request.kind}
            tab={tab}
            entry={entry}
            def={viewFor(registry.views, entry)}
            sheetRef={sheetRefOfKind}
            bottomGap={hostLayout.modalCardBottomGap}
            presentOverSheet={presentOverSheet}
            onDismiss={onCardDismiss}
            onGone={onCardGone}
            onNavigateAway={onNavigateAway}
          />
        );
      })}
    </>
  );
}

function RootBodyPresence({ onPresence, children }: { onPresence: (shown: boolean) => void; children: ReactNode }) {
  useLayoutEffect(() => {
    onPresence(true);
    return () => onPresence(false);
  }, [onPresence]);
  return children;
}

interface OverCardProps {
  tab: MapTabId;
  entry: MapSheetEntry;
  def: MapSheetViewDef<MapSheetKind> | undefined;
  sheetRef: RefObject<SheetRef | null>;
  bottomGap: number;
  presentOverSheet: (modal: RefObject<SheetRef | null>) => void;
  onDismiss: (id: number) => void;
  onGone: (id: number) => void;
  onNavigateAway: (id: number) => void;
}

function OverCard({ tab, entry, def, sheetRef, bottomGap, presentOverSheet, onDismiss, onGone, onNavigateAway }: OverCardProps) {
  useEffect(() => {
    presentOverSheet(sheetRef);
  }, [presentOverSheet, sheetRef, entry.id]);

  const handleDismiss = useCallback(() => onDismiss(entry.id), [onDismiss, entry.id]);
  const handleGone = useCallback(() => onGone(entry.id), [onGone, entry.id]);
  const handleNavigateAway = useCallback(() => onNavigateAway(entry.id), [onNavigateAway, entry.id]);

  if (def?.presentation !== 'over') return null;
  return (
    <def.View
      tab={tab}
      entry={entry}
      sheetRef={sheetRef}
      bottomGap={bottomGap}
      onDismiss={handleDismiss}
      onGone={handleGone}
      onNavigateAway={handleNavigateAway}
    />
  );
}
