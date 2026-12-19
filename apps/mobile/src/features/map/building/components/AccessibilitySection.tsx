import { View } from 'react-native';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import type { Accessibility } from '../building.types';
import { accessibilityKindsOf, type AccessibilityKind } from './accessibility.rules';
import { InfoRow } from './InfoRow';

const LABELS = {
  elevator: 'building.elevator',
  toilet: 'building.accessibleRestroom',
} as const satisfies Record<AccessibilityKind, 'building.elevator' | 'building.accessibleRestroom'>;

export function AccessibilitySection({ accessibility }: { accessibility: Accessibility | undefined }) {
  const styles = useStyles();
  const { t } = useT();
  const kinds = accessibilityKindsOf(accessibility);

  if (kinds.length === 0) {
    return (
      <View style={styles.none}>
        <Txt typography="t5" color="neutralSubtle">
          {t('building.accessibilityNone')}
        </Txt>
      </View>
    );
  }
  return (
    <View>
      {kinds.map((kind) => (
        <InfoRow key={kind} label={t(LABELS[kind])} value={t('building.accessibilityAvailable')} />
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  none: {
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x2_5,
  },
}));
