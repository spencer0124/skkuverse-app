import { useMemo, useRef, type RefObject } from 'react';
import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { createThemedStyles } from '@skkuverse/sds';
import { BrandLinkCard } from '@/components/BrandLinkCard';
import { usePromoCard } from './usePromoCard';
import { usePromoImpressions } from './usePromoImpressions';
import type { PromoSlot } from './promo.types';

interface PromoCardProps {
  slot: PromoSlot;
  viewportRef: RefObject<View | null>;
  bottomInset: number;
}

export function PromoCard({ slot, viewportRef, bottomInset }: PromoCardProps) {
  const styles = useStyles();
  const { card, params, onPress } = usePromoCard(slot);
  const cardRef = useRef<View>(null);
  const entries = useMemo(() => (params ? [{ params, ref: cardRef }] : []), [params]);
  usePromoImpressions(entries, { ref: viewportRef, top: 0, bottomInset });

  if (!card) return null;

  return (
    <View ref={cardRef} collapsable={false} style={styles.slot}>
      <BrandLinkCard {...card} onPress={onPress} />
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  slot: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x3,
  },
}));
