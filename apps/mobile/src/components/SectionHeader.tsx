import type { ReactNode } from 'react';
import { View } from 'react-native';
import { createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';

export function SectionHeader({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return <View style={styles.row}>{children}</View>;
}

const useStyles = createThemedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SdsSpacing.gutter,
    marginBottom: SdsSpacing.x3,
  },
}));
