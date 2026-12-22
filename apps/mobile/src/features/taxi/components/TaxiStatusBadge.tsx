import { Badge } from '@skkuverse/sds';
import { TAXI_STATUS_LABELS } from '../taxi.constants';
import type { TaxiStatusKind } from '../taxi.types';

const BADGE_ROLES = {
  recruiting: { color: 'positiveContrast', backgroundColor: 'positiveWeak' },
  complete: { color: 'neutral', backgroundColor: 'neutralWeak' },
  past: { color: 'neutralSubtle', backgroundColor: 'neutralWeak' },
} as const satisfies Record<TaxiStatusKind, { color: string; backgroundColor: string }>;

export function TaxiStatusBadge({ kind }: { kind: TaxiStatusKind }) {
  return (
    <Badge size="small" {...BADGE_ROLES[kind]}>
      {TAXI_STATUS_LABELS[kind]}
    </Badge>
  );
}
