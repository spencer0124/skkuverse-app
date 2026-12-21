import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useFocusEffect } from 'expo-router/react-navigation';
import { useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { SHEET_HANDOFF_CLOSE, SHEET_TAB_SWITCH, type SheetRef } from '@skkuverse/sds';
import { useScreenReader } from '@/platform/useScreenReader';
import { topEntry } from '../map-task.rules';
import { closeSheet } from '../map.service';
import { useMapStore } from '../map.store';
import type { MapTabId } from '../map-config.types';
import type { MapSheetKind } from '../sheet-stack.types';
import { REVEAL, type MapDetent } from '../sheet-detents.constants';
import { indexOfLevel, levelAtIndex, nearestLevel, openingLevel, type MapSheetStops } from '../sheet-detents.rules';
import {
  IDLE_HANDOFF,
  isClosedAt,
  releaseHandoff,
  requestHandoff,
  sheetSettled,
  type SheetHandoff,
} from '../sheet-handoff.rules';
import { decideSheetMove, tabSwitchSnap, toSheetStackLayout, type SeenSheet } from '../sheet-stack.rules';
import { NO_CARD_EXITS, stepCardExit, type CardExitEvent, type CardExits } from '../card-exit.rules';
import { useMapLayout } from '../useMapLayout';
import { useMapRegistry } from '../useMapRegistry';
import { useMapTask } from '../useMapTask';

export function useSheetStack(
  tab: MapTabId,
  stops: MapSheetStops,
  cardRefs: ReadonlyMap<MapSheetKind, RefObject<SheetRef | null>>,
  onRootDetent?: (detent: MapDetent) => void,
) {
  const { task } = useMapTask(tab);
  const { views } = useMapRegistry();
  const layout = useMapLayout();
  const { sheetTop } = layout;
  const dispatchTask = useMapStore((s) => s.dispatchTask);
  const sheetRef = useRef<SheetRef>(null);

  /** gorhom retargets a running snap by index onto new snap points. */
  const stopsNow = useRef(stops);
  useLayoutEffect(() => {
    stopsNow.current = stops;
  }, [stops]);

  /** gorhom reports an index of -1 until its first layout. */
  const sheetIndex = useSharedValue(0);

  const activeTab = useMapStore((s) => s.activeTab);
  const reducedMotion = useReducedMotion();
  const targetDetent = useRef<MapDetent | null>(null);
  const laidOut = useRef(false);
  const previousTab = useRef(activeTab);
  const { containerHeight } = layout;
  useEffect(() => {
    const previous = previousTab.current;
    previousTab.current = activeTab;
    if (activeTab !== tab || previous === tab || reducedMotion) return;
    const snap = tabSwitchSnap({
      containerHeight,
      outgoingTop: sheetTop[previous].get(),
      ownTop: sheetTop[tab].get(),
      live: nearestLevel(stopsNow.current, sheetIndex.get()),
      target: targetDetent.current,
      laidOut: laidOut.current,
    });
    if (!snap) return;
    sheetRef.current?.snapToPosition(snap.startHeight, { duration: 0 });
    const frame = requestAnimationFrame(() =>
      sheetRef.current?.snapToIndex(indexOfLevel(stopsNow.current, snap.level), SHEET_TAB_SWITCH),
    );
    return () => cancelAnimationFrame(frame);
  }, [activeTab, tab, reducedMotion, sheetTop, containerHeight, sheetIndex]);

  const handoff = useRef<SheetHandoff>(IDLE_HANDOFF);
  const waitingModal = useRef<RefObject<SheetRef | null> | null>(null);

  const presentOverSheet = useCallback(
    (modal: RefObject<SheetRef | null>) => {
      const live = sheetIndex.get();
      const { state, close, present } = requestHandoff(handoff.current, {
        closed: isClosedAt(live),
        nearest: nearestLevel(stopsNow.current, Math.max(0, live)) ?? 'min',
      });
      handoff.current = state;
      if (close) {
        waitingModal.current = modal;
        sheetRef.current?.close(SHEET_HANDOFF_CLOSE);
      }
      if (present) modal.current?.present?.();
    },
    [sheetIndex],
  );

  const handleSheetSettled = useCallback((level: MapDetent | 'closed') => {
    const { state, present } = sheetSettled(handoff.current, level);
    handoff.current = state;
    if (present) {
      const modal = waitingModal.current;
      waitingModal.current = null;
      modal?.current?.present?.();
    }
  }, []);

  const sheetReport = useRef<{ id: number; detent: MapDetent } | null>(null);
  const rootDetent = useRef<MapDetent | null>(null);

  const recordDetent = useCallback(
    (detent: MapDetent | null) => {
      if (!detent) return;
      const { stack } = useMapStore.getState().tasks[tab];
      if (!stack.some((entry) => views[entry.request.kind]?.presentation === 'swap')) {
        rootDetent.current = detent;
        onRootDetent?.(detent);
        return;
      }
      const top = topEntry(useMapStore.getState().tasks[tab]);
      if (!top || views[top.request.kind]?.presentation !== 'swap') return;
      sheetReport.current = { id: top.id, detent };
      if (top.detent !== detent) dispatchTask(tab, { type: 'setDetent', detent });
    },
    [tab, views, dispatchTask, onRootDetent],
  );

  const handleSheetChange = useCallback(
    (index: number) => {
      targetDetent.current = null;
      laidOut.current = true;
      const level = levelAtIndex(stopsNow.current, index);
      handleSheetSettled(level ?? 'closed');
      recordDetent(level);
    },
    [handleSheetSettled, recordDetent],
  );
  const handleSheetClose = useCallback(() => handleSheetSettled('closed'), [handleSheetSettled]);

  const releaseSheet = useCallback(() => {
    const { state, snapTo } = releaseHandoff(handoff.current);
    handoff.current = state;
    waitingModal.current = null;
    if (snapTo !== null) sheetRef.current?.snapToIndex(indexOfLevel(stopsNow.current, snapTo));
  }, []);

  const cardExits = useRef<CardExits>(NO_CARD_EXITS);
  const exitCard = useCallback(
    (event: CardExitEvent) => {
      const { exits, close, release, present } = stepCardExit(cardExits.current, event);
      cardExits.current = exits;
      if (close) closeSheet(tab, close);
      if (release) releaseSheet();
      if (present === null) return;
      const entry = useMapStore.getState().tasks[tab].stack.find((e) => e.id === present);
      const ref = entry && cardRefs.get(entry.request.kind);
      if (ref) presentOverSheet(ref);
    },
    [tab, releaseSheet, cardRefs, presentOverSheet],
  );

  const onNavigateAway = useCallback((id: number) => exitCard({ kind: 'navigateAway', id }), [exitCard]);
  const onCardGone = useCallback((id: number) => exitCard({ kind: 'gone', id }), [exitCard]);
  const onCardDismiss = useCallback((id: number) => exitCard({ kind: 'dismiss', id }), [exitCard]);
  useFocusEffect(useCallback(() => exitCard({ kind: 'focus' }), [exitCard]));

  const snapTo = useCallback((detent: MapDetent) => {
    if (handoff.current.restoreTo !== null) return;
    targetDetent.current = detent;
    sheetRef.current?.snapToIndex(indexOfLevel(stopsNow.current, detent));
  }, []);

  const screenReader = useScreenReader();
  const lowerToReveal = useCallback(
    () => snapTo(openingLevel(REVEAL, stopsNow.current, screenReader)),
    [snapTo, screenReader],
  );

  const seenSheet = useRef<SeenSheet | null>(null);
  const pendingMove = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (pendingMove.current !== null) cancelAnimationFrame(pendingMove.current);
    },
    [],
  );
  const snapKey = JSON.stringify(stops.position);
  useEffect(() => {
    const { seen, move } = decideSheetMove(
      seenSheet.current,
      { layout: toSheetStackLayout(task, views), levels: stops.levels, snapKey, rootDetent: rootDetent.current },
      sheetReport.current,
    );
    seenSheet.current = seen;
    if (move.kind === 'stay') return;
    if (pendingMove.current !== null) {
      cancelAnimationFrame(pendingMove.current);
      pendingMove.current = null;
    }
    const level = move.cause === 'open' ? openingLevel(move.to, stops, screenReader) : move.to;
    if (!move.deferFrame) {
      snapTo(level);
      return;
    }
    targetDetent.current = level;
    pendingMove.current = requestAnimationFrame(() => {
      pendingMove.current = null;
      snapTo(level);
    });
  }, [task, views, stops, snapKey, screenReader, snapTo]);

  return {
    sheetRef,
    sheetIndex,
    handleSheetChange,
    handleSheetClose,
    presentOverSheet,
    onCardDismiss,
    onCardGone,
    onNavigateAway,
    snapTo,
    lowerToReveal,
  };
}
