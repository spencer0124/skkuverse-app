import { ScrollView, View } from 'react-native';
import { Chip, Loader, ResultSection, TextField, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { toChoiceLabel } from '../taxi.rules';
import type { TaxiPlaceChoice, TaxiPlacesStatus } from '../taxi.types';

interface Props {
  label: string;
  placeholder: string;
  choices: readonly TaxiPlaceChoice[];
  status: TaxiPlacesStatus;
  selected: TaxiPlaceChoice | null;
  detail: string;
  error: string | null;
  onChoice: (group: string) => void;
  onDetail: (detail: string) => void;
  onRetry: () => void;
}

export function TaxiPlacePicker({ label, placeholder, choices, status, selected, detail, error, onChoice, onDetail, onRetry }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      {status === 'loading' ? <Loader size="small" /> : null}
      {status === 'error' ? (
        <ResultSection size="medium" description="장소 목록을 불러오지 못했어요" primaryActionProps={{ children: '다시 시도', onPress: onRetry }} />
      ) : null}
      {status === 'ready' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          <Chip.RadioRoot value={selected?.group ?? ''} onValueChange={onChoice} style={styles.chips}>
            {choices.map((choice) => (
              <Chip.RadioItem key={choice.group} value={choice.group}>
                <Chip.Label>{toChoiceLabel(choice)}</Chip.Label>
              </Chip.RadioItem>
            ))}
          </Chip.RadioRoot>
        </ScrollView>
      ) : null}
      <View style={styles.field}>
        <TextField
          variant="box"
          focusTone="neutral"
          accessibilityLabel={label}
          placeholder={placeholder}
          value={detail}
          onChangeText={onDetail}
          help={error ?? undefined}
          hasError={error !== null}
        />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    gap: SdsSpacing.x3,
  },
  chipsScroll: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  chips: {
    flexDirection: 'row',
    gap: SdsSpacing.x2,
  },
  field: {
    paddingHorizontal: SdsSpacing.gutter,
  },
}));
