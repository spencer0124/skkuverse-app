import { StyleSheet, View } from 'react-native';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { Pressable, Txt, createThemedStyles } from '@skkuverse/sds';
import type { FloorFact } from './floor-guide.rules';

const LABEL_WIDTH = 96;
const LINK_HIT_SLOP = { top: SdsSpacing.x1, bottom: SdsSpacing.x1 } as const;

interface FloorFactsProps {
  facts: FloorFact[];
  onConnectionTap: (targetSkkuId: number, toFloor: string) => void;
}

/** WHY: no cell paints a fill, since the sheet is glass at its lower detents and a layer fill there is an opaque block. */
export function FloorFacts({ facts, onConnectionTap }: FloorFactsProps) {
  const styles = useStyles();
  if (facts.length === 0) return null;
  return (
    <View style={styles.table}>
      {facts.map((fact, i) => {
        const { value } = fact;
        return (
          <View
            key={fact.key}
            style={[styles.row, i > 0 && styles.rowDivider]}
            accessible={value.kind === 'text'}
            accessibilityLabel={value.kind === 'text' ? `${fact.label}, ${value.text}` : undefined}
          >
            <View style={styles.labelCell}>
              <Txt typography="t5" color="neutralMuted">
                {fact.label}
              </Txt>
            </View>
            <View style={styles.valueCell}>
              {value.kind === 'text' ? (
                <Txt typography="t5" fontWeight="medium">
                  {value.text}
                </Txt>
              ) : (
                value.links.map((link) => (
                  <Pressable
                    key={`${link.targetSkkuId}:${link.toFloor}`}
                    bg="transparent"
                    feedback="color"
                    accessibilityRole="button"
                    hitSlop={LINK_HIT_SLOP}
                    onPress={() => onConnectionTap(link.targetSkkuId, link.toFloor)}
                  >
                    <Txt typography="t5" fontWeight="medium" color="brand">
                      {link.label}
                    </Txt>
                  </Pressable>
                ))
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  table: {
    marginTop: SdsSpacing.x1,
    marginBottom: SdsSpacing.x2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.stroke.neutralWeak,
    borderRadius: SdsRadius.r2,
  },
  row: {
    flexDirection: 'row',
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.stroke.neutralWeak,
  },
  labelCell: {
    width: LABEL_WIDTH,
    paddingHorizontal: SdsSpacing.x3,
    paddingVertical: SdsSpacing.x2_5,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: color.stroke.neutralWeak,
  },
  valueCell: {
    flex: 1,
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.x3,
    paddingVertical: SdsSpacing.x2_5,
  },
}));
