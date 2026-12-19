import type { ReactNode } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';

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
      {!isFirst && <View style={styles.band} />}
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
  heading: {
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x5,
    paddingBottom: SdsSpacing.x1,
  },
}));
