import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { BackHandler, Platform, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWindowDimensions } from 'react-native';
import GorhomBottomSheet, {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetSectionList,
  BottomSheetView,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
  type BottomSheetFooterProps,
  type BottomSheetHandleProps,
} from '@gorhom/bottom-sheet';
import { createThemedStyles } from '../../core/theme';
import { SurfaceContext } from '../../core/SurfaceContext';
import { GLASS_AVAILABLE } from '../glass';
import {
  endsInPage,
  largeHeightOf,
  pageSpacerHeight,
  resolveSheetPosition,
  steppedDetentIndex,
  type SheetDetent,
  type SheetPosition,
} from './detents';
import { sheetChromeAt, sheetPageRamp, SHEET_FLOAT_INSET, type SheetCardKind } from './chrome';
import { AttachedSheetBackground } from './AttachedSheetBackground';
import { SheetCardClip } from './SheetCardClip';
import { StuckSheetBackground } from './StuckSheetBackground';
import { ExpandableSheetBackground } from './ExpandableSheetBackground';
import { SHEET_HANDLE_HEIGHT, SheetHandle, type SheetHandleA11y } from './SheetHandle';
import { SheetCloseButton } from './SheetCloseButton';
import { SheetHeader } from './SheetHeader';
import { SheetScrollView } from './SheetScrollView';

export type SheetAnimationConfig = WithSpringConfig | WithTimingConfig;

export interface SheetRef {
  snapToIndex: (index: number, animationConfigs?: SheetAnimationConfig) => void;
  /** The sheet reports index -1 while it rests off the detents, and a later `snapToIndex` starts from that height. */
  snapToPosition: (position: number | string, animationConfigs?: SheetAnimationConfig) => void;
  expand: () => void;
  collapse: () => void;
  close: (animationConfigs?: SheetAnimationConfig) => void;
  forceClose: () => void;
  /** Modal sheets only. */
  present?: () => void;
  dismiss?: () => void;
}

export interface SheetProps {
  /**
   * Gorhom portals a modal to a host mounted after the provider's children, the navigator among them,
   * so it paints over a screen pushed under it; a modal that navigates dismisses first.
   */
  presentation?: 'modal' | 'inline';
  position: SheetPosition;
  surface?: 'solid' | 'glass';
  dismissible?: boolean;
  backdrop?: boolean;
  /** Percentage detents of an inline sheet resolve against the host screen's own box, which only the host can measure. */
  containerHeight?: number;
  bottomGap?: number;
  footer?: ReactNode;
  androidKeyboardInputMode?: 'adjustPan' | 'adjustResize';
  stackBehavior?: 'push' | 'replace' | 'switch';
  /** Drive a sheet from `open` or from the ref, never both: two sources of truth disagree the first time the user swipes it away. */
  open?: boolean;
  /** A copy that can trail the body by a frame, so use it only outside the sheet; inside, use `useSheetMotion`. */
  animatedIndex?: SharedValue<number>;
  /** As `animatedIndex`, a trailing copy for outside the sheet only. */
  animatedPosition?: SharedValue<number>;
  onChange?: (index: number) => void;
  onClose?: () => void;
  onDismiss?: () => void;
  /** Gorhom's `present()` takes no animation override, so a modal that must arrive fast says so here. */
  animationConfigs?: SheetAnimationConfig;
  style?: StyleProp<ViewStyle>;
  /**
   * The body is otherwise one accessibility element, which hides every control in it from VoiceOver;
   * named, the handle becomes the sheet's adjustable control.
   */
  accessibility?: { label: string; detentLabels?: Partial<Record<SheetDetent, string>> };
  children?: ReactNode;
}

function SheetRoot(
  {
    presentation = 'modal',
    position,
    surface = 'solid',
    dismissible,
    backdrop = false,
    containerHeight,
    bottomGap = SHEET_FLOAT_INSET,
    footer,
    androidKeyboardInputMode = 'adjustPan',
    stackBehavior = 'switch',
    open,
    animatedIndex,
    animatedPosition,
    onChange,
    onClose,
    onDismiss,
    animationConfigs,
    style,
    accessibility,
    children,
  }: SheetProps,
  ref: React.Ref<SheetRef>,
) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  // Gorhom needs a ref object, not a callback ref: with a callback ref every `dismiss()` silently does nothing,
  // so `ownRef` goes to gorhom and the caller gets a handle that delegates to it.
  const ownRef = useRef<SheetRef | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      snapToIndex: (i: number, animationConfigs?: SheetAnimationConfig) => ownRef.current?.snapToIndex(i, animationConfigs),
      snapToPosition: (position: number | string, animationConfigs?: SheetAnimationConfig) =>
        ownRef.current?.snapToPosition(position, animationConfigs),
      expand: () => ownRef.current?.expand(),
      collapse: () => ownRef.current?.collapse(),
      close: (animationConfigs?: SheetAnimationConfig) => ownRef.current?.close(animationConfigs),
      forceClose: () => ownRef.current?.forceClose(),
      present: () => ownRef.current?.present?.(),
      dismiss: () => ownRef.current?.dismiss?.(),
    }),
    [],
  );

  useEffect(() => {
    if (open == null) return;
    if (open) ownRef.current?.present?.();
    else ownRef.current?.dismiss?.();
  }, [open]);

  const isModal = presentation === 'modal';

  const [up, setUp] = useState(false);
  const handleAnimate = useCallback((_from: number, to: number) => {
    if (to >= 0) setUp(true);
  }, []);
  const handleChange = useCallback(
    (i: number) => {
      setUp(i >= 0);
      onChange?.(i);
    },
    [onChange],
  );
  const handleDismiss = useCallback(() => {
    setUp(false);
    onDismiss?.();
  }, [onDismiss]);

  // Android: gorhom ignores the back button, and back handlers run newest first, so a stacked sheet closes before the one under it
  // and a screen's own handler waits until no sheet is up.
  useEffect(() => {
    if (Platform.OS !== 'android' || !isModal || !up) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      ownRef.current?.dismiss?.();
      return true;
    });
    return () => sub.remove();
  }, [isModal, up]);

  const ownIndex = useSharedValue(-1);
  const ownPosition = useSharedValue(0);
  const index = animatedIndex ?? ownIndex;
  const sheetTop = animatedPosition ?? ownPosition;

  const pageAtTop = endsInPage(position);
  const box = containerHeight ?? windowHeight;
  const largeHeight = largeHeightOf(box, insets.top, pageAtTop);
  const glass = surface === 'glass' && GLASS_AVAILABLE;
  const resolved = useMemo(
    () => resolveSheetPosition(position, largeHeight, glass ? bottomGap : 0),
    [position, largeHeight, glass, bottomGap],
  );

  const canDismiss = dismissible ?? isModal;
  // Gorhom's one pair of panning props both moves the sheet between detents and swipes it away, so a stuck sheet that may be dismissed still pans.
  const panning = resolved.movesBetweenDetents || canDismiss;

  const floatsStatically = glass && !resolved.attachesAtTop;
  const travels = glass && resolved.attachesAtTop && resolved.movesBetweenDetents;
  const cardKind: SheetCardKind = travels ? 'travelling' : floatsStatically ? 'floating' : 'attached';

  const announcedByHandle = accessibility !== undefined && panning;

  const renderBackground = useCallback(
    ({ style: bgStyle, pointerEvents }: BottomSheetBackgroundProps) => {
      const announces = !announcedByHandle;
      if (travels) {
        return (
          <ExpandableSheetBackground
            style={bgStyle}
            pointerEvents={pointerEvents}
            lastIndex={resolved.lastIndex}
            floatBottomGap={bottomGap}
            announces={announces}
            pageAtTop={pageAtTop}
            fillByIndex={resolved.fillByIndex}
          />
        );
      }
      if (floatsStatically) {
        return (
          <StuckSheetBackground
            style={bgStyle}
            pointerEvents={pointerEvents}
            bottomGap={bottomGap}
            announces={announces}
            fillByIndex={resolved.fillByIndex}
          />
        );
      }
      return (
        <AttachedSheetBackground
          style={bgStyle}
          pointerEvents={pointerEvents}
          announces={announces}
          lastIndex={resolved.lastIndex}
          pageAtTop={pageAtTop}
        />
      );
    },
    [travels, floatsStatically, resolved.lastIndex, resolved.fillByIndex, bottomGap, announcedByHandle, pageAtTop],
  );

  const stepDetent = useCallback(
    (step: 'increment' | 'decrement') => {
      const next = steppedDetentIndex(index.get(), resolved.lastIndex, step);
      if (next !== null) ownRef.current?.snapToIndex(next);
    },
    [index, resolved.lastIndex],
  );
  const accessibilityLabel = accessibility?.label;
  const smallLabel = accessibility?.detentLabels?.small;
  const mediumLabel = accessibility?.detentLabels?.medium;
  const largeLabel = accessibility?.detentLabels?.large;
  const { stopLabels } = resolved;
  const handleA11y = useMemo<SheetHandleA11y | undefined>(() => {
    if (accessibilityLabel === undefined) return undefined;
    if (position.kind === 'stops') return { label: accessibilityLabel, detentLabels: stopLabels, onStep: stepDetent };
    const byName: Partial<Record<SheetDetent, string>> = { small: smallLabel, medium: mediumLabel, large: largeLabel };
    const names = position.kind === 'expandable' ? position.detents : [];
    return { label: accessibilityLabel, detentLabels: names.map((name) => byName[name]), onStep: stepDetent };
  }, [accessibilityLabel, smallLabel, mediumLabel, largeLabel, position, stopLabels, stepDetent]);

  const fadingHandle = useAnimatedStyle(
    () => ({ opacity: sheetChromeAt(index.get(), resolved.lastIndex, pageAtTop).handleOpacity }),
    [resolved.lastIndex, pageAtTop],
  );
  const renderHandle = useCallback(
    ({ animatedIndex: handleIndex }: BottomSheetHandleProps) => {
      const handle = <SheetHandle a11y={handleA11y} animatedIndex={handleIndex} />;
      return pageAtTop ? <Animated.View style={fadingHandle}>{handle}</Animated.View> : handle;
    },
    [handleA11y, pageAtTop, fadingHandle],
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
        opacity={1}
        style={[props.style, glass ? styles.scrimGlass : styles.scrim]}
      />
    ),
    [glass, styles],
  );

  // Provided inside the content, not around the sheet: a modal's content is portalled and takes context from the portal host.
  const contentSurface = surface === 'glass' ? 'glass' : 'opaque';

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={0}>
        <SurfaceContext.Provider value={contentSurface}>{footer}</SurfaceContext.Provider>
      </BottomSheetFooter>
    ),
    [footer, contentSurface],
  );

  // A prop an animated style once wrote stays on the native view after the style leaves the array,
  // so this is one animated style for every sheet, never swapped for a static one.
  const bodyInset = useAnimatedStyle(
    () => ({
      marginHorizontal: travels
        ? sheetChromeAt(index.get(), resolved.lastIndex, pageAtTop).sideInset
        : floatsStatically
          ? SHEET_FLOAT_INSET
          : 0,
    }),
    [travels, floatsStatically, resolved.lastIndex, pageAtTop],
  );
  const bodyStyle = [bodyInset, style];

  const spacerHeight = pageSpacerHeight(insets.top, SHEET_HANDLE_HEIGHT);
  const pageSpacer = useAnimatedStyle(
    () => ({ height: spacerHeight * sheetPageRamp(index.get(), resolved.lastIndex) }),
    [spacerHeight, resolved.lastIndex],
  );

  const shared = {
    snapPoints: resolved.snapPoints,
    enableDynamicSizing: resolved.enableDynamicSizing,
    animatedIndex: index,
    animatedPosition: sheetTop,
    handleComponent: panning ? (accessibilityLabel === undefined && !pageAtTop ? SheetHandle : renderHandle) : null,
    accessible: accessibility ? false : undefined,
    backgroundComponent: renderBackground,
    backdropComponent: backdrop ? renderBackdrop : undefined,
    footerComponent: footer != null ? renderFooter : undefined,
    enableHandlePanningGesture: panning,
    enableContentPanningGesture: panning,
    enablePanDownToClose: canDismiss,
    enableOverDrag: resolved.attachesAtTop,
    detached: floatsStatically,
    bottomInset: floatsStatically ? bottomGap : 0,
    android_keyboardInputMode: androidKeyboardInputMode,
    onChange: isModal ? handleChange : onChange,
    onAnimate: isModal ? handleAnimate : undefined,
    onClose,
    animationConfigs,
    style: bodyStyle,
    children: (
      <SurfaceContext.Provider value={contentSurface}>
        <SheetCardClip kind={cardKind} lastIndex={resolved.lastIndex} pageAtTop={pageAtTop} floatBottomGap={bottomGap}>
          {pageAtTop ? <Animated.View style={pageSpacer} /> : null}
          {children}
        </SheetCardClip>
      </SurfaceContext.Provider>
    ),
  } as const;

  if (isModal) {
    return (
      <BottomSheetModal
        ref={ownRef as React.RefObject<BottomSheetModal>}
        {...shared}
        index={resolved.initialIndex}
        stackBehavior={stackBehavior}
        onDismiss={handleDismiss}
      />
    );
  }

  return (
    <GorhomBottomSheet
      ref={ownRef as React.RefObject<GorhomBottomSheet>}
      {...shared}
      index={resolved.initialIndex}
    />
  );
}

const SheetForwarded = forwardRef<SheetRef, SheetProps>(SheetRoot);
SheetForwarded.displayName = 'Sheet';

/** Sheet content registers with the draggable context only through gorhom's own scrollables, and one cannot nest inside another. */
export const Sheet = Object.assign(SheetForwarded, {
  View: BottomSheetView,
  ScrollView: SheetScrollView,
  FlatList: BottomSheetFlatList,
  SectionList: BottomSheetSectionList,
  Header: SheetHeader,
  CloseButton: SheetCloseButton,
  Handle: SheetHandle,
});

const useStyles = createThemedStyles(({ color }) => ({
  scrim: {
    backgroundColor: color.bg.overlay,
  },
  scrimGlass: {
    backgroundColor: color.bg.overlayMuted,
  },
}));
