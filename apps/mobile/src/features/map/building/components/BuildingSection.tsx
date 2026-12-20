import type { ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { SECTION_GAP } from './building-sections.rules';

interface BuildingSectionProps {
  title: string;
  /** WHY: the first section sits under the chip row with no band above it. */
  isFirst?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
}

export function BuildingSection({ title, isFirst = false, onLayout, children }: BuildingSectionProps) {
  const styles = useStyles();
  return (
    <View onLayout={onLayout}>
      {!isFirst && (
        <View style={styles.gap}>
          <View style={styles.hairline} />
        </View>
      )}
      <Txt typography="t7" fontWeight="bold" accessibilityRole="header" style={styles.heading}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  // WHY: the sheet's content surface is glass at every detent, so a filled band is an opaque strip over the glass; a hairline in an empty gap is the line sheet's own separator.
  gap: {
    height: SECTION_GAP,
    justifyContent: 'center',
  },
  hairline: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: color.stroke.neutralWeak,
  },
  heading: {
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x5,
    paddingBottom: SdsSpacing.x1,
  },
}));
