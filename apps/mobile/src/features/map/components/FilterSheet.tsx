import { forwardRef } from 'react';
import { View } from 'react-native';
import { useT, SdsSpacing } from '@skkuverse/shared';
import { MapTile } from './MapTile';
import { useFilterLayerState } from './useFilterLayerState';
import { toCssColor } from './canvas/css-color.rules';
import { Sheet, SheetCloseButton, Tossface, useSheetBottomInset, type SheetRef, createThemedStyles, useSemanticColors, Txt } from '@skkuverse/sds';
import { logLayerToggle } from '@/platform/analytics';
import type { MapConfig, MapLayerDef } from '../map-config.types';
import { SHEET_CONTENT_BOTTOM } from '../sheet-detents.constants';
import { isLayerVisible, type LayerVisibilityInputs } from '../layers.rules';

const LAYER_EMOJI: Readonly<Record<string, string>> = {
  building_numbers: '\u{1F522}',
  building_labels: '\u{1F3E2}',
};
const LAYER_EMOJI_FALLBACK = '\u{1F4CD}';

function LayerBadge({ layer }: { layer: MapLayerDef }) {
  const color = useSemanticColors();
  const styles = useStyles();
  const emoji = LAYER_EMOJI[layer.id];
  if (emoji) return <Tossface size={17} style={styles.badgeEmoji}>{emoji}</Tossface>;
  if (layer.style?.color) {
    return (
      <View
        style={[
          styles.badgeDot,
          { backgroundColor: toCssColor(layer.style.color, color.bg.brandSolid) },
        ]}
      />
    );
  }
  return <Tossface size={17} style={styles.badgeEmoji}>{LAYER_EMOJI_FALLBACK}</Tossface>;
}

interface FilterSheetProps {
  mapConfig: MapConfig;
  layerState: LayerVisibilityInputs;
  bottomGap: number | null;
  now: number;
}

export const FilterSheet = forwardRef<SheetRef, FilterSheetProps>(
  function FilterSheet({ mapConfig, layerState, bottomGap, now }, ref) {
    const styles = useStyles();
    const { setLayerOverride } = useFilterLayerState();
    const { t } = useT();
    const bottomInset = useSheetBottomInset();

    return (
      <Sheet
        ref={ref}
        position={{ kind: 'stuck', detent: 'medium' }}
        surface="glass"
        dismissible={false}
        backdrop
        bottomGap={bottomGap ?? undefined}
        stackBehavior="replace"
      >
        <View style={styles.header}>
          <Txt typography="t7" fontWeight="bold" style={styles.headerTitle}>{t('filter.layer')}</Txt>
          <SheetCloseButton label={t('common.close')} />
        </View>

        <Sheet.ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: SHEET_CONTENT_BOTTOM + bottomInset }]}
          bounces={false}
          overScrollMode="never"
        >
          <View style={styles.grid}>
            {mapConfig.layers
              .filter((layer) => layer.userConfigurable !== false)
              .map((layer) => {
                const visible = isLayerVisible(layer, layerState, now);
                return (
                  <View key={layer.id} style={styles.col}>
                    <MapTile
                      label={layer.label}
                      selected={visible}
                      onPress={() => {
                        setLayerOverride(layer.id, !visible);
                        logLayerToggle(layer.id, !visible);
                      }}
                      badge={<LayerBadge layer={layer} />}
                    />
                  </View>
                );
              })}
          </View>
        </Sheet.ScrollView>
      </Sheet>
    );
  },
);

const BADGE_DOT_SIZE = 14;

const useStyles = createThemedStyles(({ color }) => ({
  badgeDot: {
    width: BADGE_DOT_SIZE,
    height: BADGE_DOT_SIZE,
    borderRadius: BADGE_DOT_SIZE / 2,
  },
  content: {
    padding: SdsSpacing.x4,
    paddingTop: 0,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    paddingHorizontal: SdsSpacing.x4,
    paddingTop: SdsSpacing.x5,
    paddingBottom: SdsSpacing.x2,
  },
  headerTitle: {
    color: color.fg.neutral,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SdsSpacing.x1_5,
  },
  col: {
    width: '25%',
    paddingHorizontal: SdsSpacing.x1_5,
    marginBottom: SdsSpacing.x2,
  },
  badgeEmoji: {
    // eslint-disable-next-line sds/no-type-size-literal -- the emoji's line box inside the badge; an emoji is not on the type scale
    lineHeight: 20,
  },
}));
