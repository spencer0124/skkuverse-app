import { View } from 'react-native';
import { CheckIcon } from 'phosphor-react-native';
import { ListRow, Loader, ResultSection, Sheet, Txt, createThemedStyles, useSemanticColors, useSheetBottomInset } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiFilterKey, TaxiFilterOption } from '../board.rules';
import type { TaxiPlacesStatus } from '../taxi.types';

interface Props {
  sheet: { key: TaxiFilterKey; title: string; selected: string | null; options: TaxiFilterOption[] } | null;
  placesStatus: TaxiPlacesStatus;
  onRetryPlaces: () => void;
  onPick: (value: string | null) => void;
  onClose: () => void;
}

const ANY: TaxiFilterOption = { value: '', label: '전체' };

export function TaxiFilterSheet({ sheet, placesStatus, onRetryPlaces, onPick, onClose }: Props) {
  const styles = useStyles();
  const color = useSemanticColors();
  const bottomInset = useSheetBottomInset();
  const status = sheet?.key === 'date' ? 'ready' : placesStatus;
  const options = sheet && status === 'ready' ? [ANY, ...sheet.options] : [];
  return (
    <Sheet open={sheet !== null} position={{ kind: 'fit' }} backdrop onDismiss={onClose} accessibility={{ label: sheet?.title ?? '' }}>
      <Sheet.View style={[styles.content, { paddingBottom: SdsSpacing.x4 + bottomInset }]}>
        <View style={styles.title}>
          <Txt typography="t7" fontWeight="bold" color="neutral">
            {sheet?.title}
          </Txt>
        </View>
        {status === 'loading' ? <Loader size="small" /> : null}
        {status === 'error' ? (
          <ResultSection size="medium" description="장소 목록을 불러오지 못했어요" primaryActionProps={{ children: '다시 시도', onPress: onRetryPlaces }} />
        ) : null}
        {options.map((option) => {
          const value = option === ANY ? null : option.value;
          const isSelected = value === (sheet?.selected ?? null);
          return (
            <ListRow
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              verticalPadding="small"
              onPress={() => onPick(value)}
              contents={<ListRow.Texts layout="1RowTypeA" top={option.label} topProps={{ fontWeight: isSelected ? 'bold' : 'regular' }} />}
              right={isSelected ? <CheckIcon size={SdsSpacing.x5} color={color.fg.brand} /> : null}
            />
          );
        })}
      </Sheet.View>
    </Sheet>
  );
}

const useStyles = createThemedStyles(() => ({
  content: {
    paddingTop: SdsSpacing.x5,
  },
  title: {
    paddingHorizontal: SdsSpacing.x6,
    paddingBottom: SdsSpacing.x2,
  },
}));
