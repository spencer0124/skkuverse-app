import type { ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { Txt, createThemedStyles, useSurface } from '@skkuverse/sds';

interface BuildingSectionProps {
  title: string;
  /** WHY: the first section sits under the chip row with no band above it. */
  isFirst?: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
}

export function BuildingSection({ title, isFirst = false, onLayout, children }: BuildingSectionProps) {
  const styles = useStyles();
  // WHY: the sheet is glass at its lower detents, where a filled band is an opaque strip; both separators are one height, so the list does not shift between detents.
  const onGlass = useSurface() === 'glass';
  return (
    <View onLayout={onLayout}>
      {!isFirst && (onGlass ? <View style={styles.hairlineGap}><View style={styles.hairline} /></View> : <View style={styles.band} />)}
      <Txt typography="t7" fontWeight="bold" accessibilityRole="header" style={styles.heading}>
        {title}
      </Txt>
      {children}
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  band: {
    height: SdsSpacing.x4,
    backgroundColor: color.bg.neutralMuted,
  },
  hairlineGap: {
    height: SdsSpacing.x4,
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
