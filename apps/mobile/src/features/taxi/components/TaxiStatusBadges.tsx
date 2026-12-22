import { View } from 'react-native';
import { Badge, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { TAXI_STATUS_LABELS } from '../taxi.constants';
import type { TaxiStatus, TaxiStatusKind } from '../taxi.types';
import { toStatusKinds } from '../taxi.rules';

const BADGE_ROLES = {
  recruiting: { color: 'positiveContrast', backgroundColor: 'positiveWeak' },
  complete: { color: 'neutral', backgroundColor: 'neutralWeak' },
  past: { color: 'neutralSubtle', backgroundColor: 'neutralWeak' },
} as const satisfies Record<TaxiStatusKind, { color: string; backgroundColor: string }>;

export function TaxiStatusBadges({ status }: { status: TaxiStatus }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {toStatusKinds(status).map((kind) => (
        <Badge key={kind} size="small" {...BADGE_ROLES[kind]}>
          {TAXI_STATUS_LABELS[kind]}
        </Badge>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  row: {
    flexDirection: 'row',
    gap: SdsSpacing.x1,
  },
}));
