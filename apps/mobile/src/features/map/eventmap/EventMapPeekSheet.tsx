import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pickI18nText, SdsSpacing, useT } from '@skkuverse/shared';
import {
  GLASS_AVAILABLE,
  Sheet,
  SheetCloseButton,
  SHEET_HANDOFF_RISE,
  Txt,
  type SheetPosition,
} from '@skkuverse/sds';
import { InstagramInlineButton } from './components/PlaceActionsRow';
import { PlaceSheetScroll } from './components/PlaceSheetScroll';
import { trackPlaceAction } from './components/usePlaceNavigate';
import { placeSheetOpensTall, soleInstagram } from './place-detail.rules';
import { usePlaceSheet } from './usePlaceSheet';
import type { MapSheetCardProps } from '../sheet-views.types';
import { useAppLanguage } from '../useAppLanguage';
import { SHEET_CONTENT_BOTTOM } from '../sheet-detents.constants';

const DETENTS = ['small', 'large'] as const;
const POSITION: SheetPosition = { kind: 'expandable', detents: DETENTS };
const POSITION_TALL: SheetPosition = { kind: 'expandable', detents: DETENTS, initial: 'large' };

export function EventMapPeekSheet({ entry, sheetRef, bottomGap, onDismiss, onGone, onNavigateAway }: MapSheetCardProps<'event'>) {
  const { t } = useT();
  const lang = useAppLanguage();
  const { place, detail, now, gone } = usePlaceSheet(entry);

  useEffect(() => {
    if (!gone) return;
    onGone();
    sheetRef.current?.dismiss?.();
  }, [gone, sheetRef, onGone]);

  const bottomPadding = SHEET_CONTENT_BOTTOM + useSheetBottomClearance(bottomGap);
  const instagram = place ? soleInstagram(place.actions, detail?.actions ?? []) : null;

  const wasSmall = useRef(false);
  const onChange = (index: number) => {
    if (DETENTS[index] === 'large' && wasSmall.current) trackPlaceAction('expand');
    wasSmall.current = DETENTS[index] === 'small';
  };

  return (
    <Sheet
      ref={sheetRef}
      position={placeSheetOpensTall(place) ? POSITION_TALL : POSITION}
      surface="glass"
      bottomGap={bottomGap}
      stackBehavior="replace"
      animationConfigs={SHEET_HANDOFF_RISE}
      onChange={onChange}
      onDismiss={() => {
        wasSmall.current = false;
        onDismiss();
      }}
    >
      <View style={styles.header}>
        {place ? (
          <View style={styles.headerTitle}>
            <Txt typography="t7" fontWeight="bold" color="neutral" numberOfLines={2}>
              {pickI18nText(place.text, lang)}
            </Txt>
            {instagram ? <InstagramInlineButton action={instagram} /> : null}
          </View>
        ) : null}
        <SheetCloseButton label={t('common.close')} />
      </View>
      {place ? (
        <PlaceSheetScroll
          place={place}
          detail={detail}
          now={now}
          bottomPadding={bottomPadding}
          onNavigateAway={onNavigateAway}
        />
      ) : (
        <Sheet.ScrollView style={styles.empty}>{null}</Sheet.ScrollView>
      )}
    </Sheet>
  );
}

function useSheetBottomClearance(floatingCardGap: number): number {
  const { bottom: systemInset } = useSafeAreaInsets();
  return GLASS_AVAILABLE ? floatingCardGap : systemInset;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SdsSpacing.x2,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: SdsSpacing.gutter,
    paddingBottom: SdsSpacing.x2,
  },
  headerTitle: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: SdsSpacing.x2,
    rowGap: SdsSpacing.x1,
    paddingTop: SdsSpacing.x1,
  },
  empty: { flex: 1 },
});
