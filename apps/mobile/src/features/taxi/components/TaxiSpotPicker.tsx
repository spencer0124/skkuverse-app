import { View } from 'react-native';
import { Chip, Loader, ResultSection, TextField, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiDraftSpot } from '../compose.rules';
import type { TaxiSpot } from '../taxi.types';

const CUSTOM = 'custom';

interface Props {
  spots: TaxiSpot[];
  status: 'loading' | 'error' | 'ready';
  selected: TaxiDraftSpot | null;
  onPick: (spot: TaxiSpot) => void;
  onCustom: () => void;
  onCustomText: (text: string) => void;
  onRetry: () => void;
}

export function TaxiSpotPicker({ spots, status, selected, onPick, onCustom, onCustomText, onRetry }: Props) {
  const styles = useStyles();
  const value = selected === null ? '' : selected.kind === 'custom' ? CUSTOM : selected.id;
  const handleChange = (next: string) => {
    if (next === CUSTOM) return onCustom();
    const spot = spots.find((candidate) => candidate.id === next);
    if (spot) onPick(spot);
  };
  return (
    <View style={styles.container}>
      {status === 'loading' ? <Loader size="small" /> : null}
      {status === 'error' ? (
        <ResultSection
          size="medium"
          description="출발 장소 목록을 불러오지 못했어요"
          primaryActionProps={{ children: '다시 시도', onPress: onRetry }}
        />
      ) : null}
      <Chip.RadioRoot value={value} onValueChange={handleChange} style={styles.chips}>
        {spots.map((spot) => (
          <Chip.RadioItem key={spot.id} value={spot.id}>
            <Chip.Label>{spot.label}</Chip.Label>
          </Chip.RadioItem>
        ))}
        <Chip.RadioItem value={CUSTOM}>
          <Chip.Label>직접 입력</Chip.Label>
        </Chip.RadioItem>
      </Chip.RadioRoot>
      {selected?.kind === 'custom' ? (
        <TextField variant="box" label="출발 장소" value={selected.text} onChangeText={onCustomText} help="40자까지 입력할 수 있어요" />
      ) : null}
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
