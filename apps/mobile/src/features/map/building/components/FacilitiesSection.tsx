import { View } from 'react-native';
import { InfoRow } from './InfoRow';
import type { FacilityRow } from './facilities.rules';

export function FacilitiesSection({ rows }: { rows: FacilityRow[] }) {
  return (
    <View>
      {rows.map((row) => (
        <InfoRow key={row.key} label={row.label} value={row.floors} />
      ))}
    </View>
  );
}
