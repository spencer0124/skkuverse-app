import { View } from 'react-native';
import { CaretRightIcon } from 'phosphor-react-native';
import { hexToColor, legibleOn, SdsRadius, SdsSpacing, withAlpha } from '@skkuverse/shared';
import { LineMarker } from '@/components/LineMarker';
import { TransitGlyph } from './TransitGlyph';
import { Pressable, createThemedStyles, useResolvedScheme, useSemanticColors, Txt } from '@skkuverse/sds';
import type { TransitRowItem } from '../transit.types';

export const TRANSIT_ROW = {
  paddingHorizontal: SdsSpacing.gutter,
  paddingVertical: SdsSpacing.x2_5,
  gap: SdsSpacing.x3_5,
} as const;

export const TRANSIT_TITLE_INSET = SdsSpacing.gutter + SdsSpacing.x6 + SdsSpacing.x3_5;

const BUNDLED_GLYPHS = new Set(['shuttle', 'village', 'subway', 'taxi']);

const BADGE_FILL_ALPHA = 0.12;

interface TransitItemRowProps {
  item: TransitRowItem;
  onPress: () => void;
  inset?: boolean;
  divider?: boolean;
}

export function TransitItemRow({ item, onPress, inset = false, divider = true }: TransitItemRowProps) {
  const semantic = useSemanticColors();
  const scheme = useResolvedScheme();
  const styles = useStyles();
  const badgeColor = (hex: string) => {
    const served = hexToColor(hex, semantic.bg.dataBrand);
    return scheme === 'dark' ? legibleOn(served, semantic.bg.layerDefault, { fill: BADGE_FILL_ALPHA }) : served;
  };
  const badge = item.kind === 'subway' ? null : { text: item.icon.text, color: badgeColor(item.icon.color) };
  const glyph =
    item.kind === 'subway' ? 'subway' : BUNDLED_GLYPHS.has(item.icon.type) ? item.icon.type : 'default';

  return (
    <>
      <Pressable
        bg="layerDefault"
        scaleScope="content"
        style={[styles.row, inset && styles.insetRow]}
        contentStyle={styles.rowContent}
        onPress={onPress}
      >
        <TransitGlyph iconType={glyph} size={24} />

        <View style={styles.content}>
          <View style={styles.labelRow}>
            <Txt typography="t5" fontWeight="bold" style={styles.label} numberOfLines={1}>
              {item.title}
            </Txt>
            {item.kind === 'subway' ? (
              <View style={styles.markers}>
                {item.lines.map((l) => (
                  <LineMarker key={l.code} text={l.marker.text} color={l.marker.color} />
                ))}
              </View>
            ) : (
              badge && (
                  <View
                    style={[
                      styles.badge,
                      {
                        backgroundColor: withAlpha(badge.color, BADGE_FILL_ALPHA),
                        borderColor: badge.color + '4D',
                      },
                    ]}
                  >
                    <Txt typography="t1" fontWeight="medium" style={{ color: badge.color }}>
                      {badge.text}
                    </Txt>
                  </View>
                )
            )}
          </View>

          {item.subtitle != null && (
            <Txt typography="t3" style={styles.subtitle} numberOfLines={1}>
              {item.subtitle}
            </Txt>
          )}

          {item.kind === 'bus' && item.mark !== undefined && (
            <Txt typography="t3" fontWeight="medium" color="warningContrast" numberOfLines={1}>
              {item.mark}
            </Txt>
          )}
        </View>

        <CaretRightIcon size={20} color={semantic.fg.placeholder} />
      </Pressable>
      {divider && <View style={[styles.divider, inset && styles.insetDivider]} />}
    </>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  row: {
    paddingHorizontal: TRANSIT_ROW.paddingHorizontal,
    paddingVertical: TRANSIT_ROW.paddingVertical,
  },
  insetRow: {
    paddingLeft: TRANSIT_TITLE_INSET,
  },
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TRANSIT_ROW.gap,
  },
  content: {
    flex: 1,
    gap: SdsSpacing.x0_5,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x2,
  },
  label: {
    color: color.fg.neutral,
    flexShrink: 1,
  },
  markers: {
    flexDirection: 'row',
    gap: SdsSpacing.x1,
  },
  badge: {
    borderWidth: 0.5,
    borderRadius: SdsRadius.r1,
    paddingHorizontal: SdsSpacing.x1,
    paddingVertical: 0,
  },
  subtitle: {
    color: color.fg.neutralSubtle,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  divider: {
    height: 0.5,
    backgroundColor: color.stroke.neutralSubtle,
    marginLeft: SdsSpacing.gutter,
  },
  insetDivider: {
    marginLeft: TRANSIT_TITLE_INSET,
  },
}));
