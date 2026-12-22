import { View } from 'react-native';
import { Chip, TextField, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { TAXI_PLACE_GROUP_LABELS } from '../taxi.constants';
import { TAXI_PLACE_GROUPS, isPlaceGroup } from '../taxi.rules';
import type { TaxiPlace, TaxiPlaceGroup } from '../taxi.types';

interface Props {
  label: string;
  place: TaxiPlace;
  error: string | null;
  onGroup: (group: TaxiPlaceGroup) => void;
  onDetail: (detail: string) => void;
}

export function TaxiPlacePicker({ label, place, error, onGroup, onDetail }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <Chip.RadioRoot value={place.group} onValueChange={(value) => isPlaceGroup(value) && onGroup(value)} style={styles.chips}>
        {TAXI_PLACE_GROUPS.map((group) => (
          <Chip.RadioItem key={group} value={group}>
            <Chip.Label>{TAXI_PLACE_GROUP_LABELS[group]}</Chip.Label>
          </Chip.RadioItem>
        ))}
      </Chip.RadioRoot>
      <TextField
        variant="box"
        focusTone="neutral"
        accessibilityLabel={label}
        placeholder="정문, 4번 출구처럼 입력해 주세요"
        value={place.detail}
        onChangeText={onDetail}
        help={error ?? undefined}
        hasError={error !== null}
      />
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.gutter,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SdsSpacing.x2,
  },
}));
