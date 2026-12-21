import { useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { CaretRightIcon } from 'phosphor-react-native';
import { Pressable, Toast, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { useT, SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { SectionHeader } from '@/components/SectionHeader';
import { TileEmoji, TossfaceTile, tossfaceGridMetrics } from '@/components/TossfaceButtonGrid';
import { GlowBackdrop } from '@/components/GlowBackdrop';
import type { MiniAppFeedSectionCard } from './feed.types';
import { useMiniAppFeedSection } from './useMiniAppFeedSection';

export function MiniAppFeedSection({ miniAppId, title: sectionTitle }: { miniAppId: string; title?: string }) {
  const color = useSemanticColors();
  const styles = useStyles();
  const { t } = useT();
  const { width: screenW } = useWindowDimensions();
  const { innerWidth, itemSize, gap } = useMemo(() => tossfaceGridMetrics(screenW), [screenW]);
  const { title, card, pushNotice, openList, onPressCard, onCloseNotice } = useMiniAppFeedSection({
    miniAppId,
    title: sectionTitle,
  });

  return (
    <View style={styles.section}>
      <SectionHeader>
        <Txt
          typography="t9"
          fontWeight="bold"
          color="neutral"
          numberOfLines={1}
          style={styles.title}
          accessibilityRole="header"
        >
          {title}
        </Txt>
        <Pressable
          onPress={openList}
          bg="transparent"
          style={styles.moreBtn}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`${title} ${t('common.viewAll')}`}
        >
          <Txt typography="t3" color="neutralSubtle">
            {t('common.viewAll')}
          </Txt>
          <CaretRightIcon size={12} color={color.fg.placeholder} />
        </Pressable>
      </SectionHeader>
      <TossfaceTile
        onPress={onPressCard}
        style={[styles.box, { width: innerWidth, height: itemSize, marginBottom: gap }]}
        accessibilityRole="button"
        accessibilityLabel={card.a11yLabel}
      >
        {card.kind === 'latest' && card.fresh ? (
          <GlowBackdrop color={color.fg.ai} tint={color.bg.aiWeak} borderRadius={SdsRadius.r4} breaths="forever" />
        ) : null}
        <TileEmoji>{'\u{1F4E2}'}</TileEmoji>
        <View style={styles.content}>{renderCardText(card)}</View>
        <CaretRightIcon size={18} color={color.fg.placeholder} style={styles.chevron} />
      </TossfaceTile>
      <Toast open={pushNotice !== null} text={pushNotice ?? ''} onClose={onCloseNotice} />
    </View>
  );
}

function renderCardText(card: MiniAppFeedSectionCard) {
  switch (card.kind) {
    case 'askPush':
    case 'latest':
      return (
        <>
          <Txt typography="t4" fontWeight="semiBold" color="neutral" numberOfLines={1}>
            {card.title}
          </Txt>
          <Txt typography="t4" color="neutralSubtle" numberOfLines={1}>
            {card.body}
          </Txt>
        </>
      );
    case 'empty':
      return (
        <Txt typography="t4" color="neutralSubtle" numberOfLines={1}>
          {card.body}
        </Txt>
      );
  }
}

const useStyles = createThemedStyles(() => ({
  section: {
    alignSelf: 'stretch',
    marginTop: SdsSpacing.x3,
  },
  title: {
    flex: 1,
    marginRight: SdsSpacing.x3,
  },
  moreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x0_5,
    flexShrink: 0,
    borderRadius: SdsRadius.r1,
  },
  box: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x4,
  },
  content: {
    flex: 1,
    gap: SdsSpacing.x0_5,
  },
  chevron: {
    flexShrink: 0,
  },
}));
