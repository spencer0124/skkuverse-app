import { View } from 'react-native';
import { CheckIcon } from 'phosphor-react-native';
import { ListRow, Sheet, Txt, createThemedStyles, useSemanticColors, useSheetBottomInset } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiFilterOption } from '../board.rules';

interface Props {
  sheet: { title: string; selected: string | null; options: TaxiFilterOption[] } | null;
  onPick: (value: string | null) => void;
  onClose: () => void;
}

const ANY: TaxiFilterOption = { value: '', label: '전체' };

export function TaxiFilterSheet({ sheet, onPick, onClose }: Props) {
  const styles = useStyles();
  const color = useSemanticColors();
  const bottomInset = useSheetBottomInset();
  const options = sheet ? [ANY, ...sheet.options] : [];
  return (
    <Sheet open={sheet !== null} position={{ kind: 'fit' }} backdrop onDismiss={onClose} accessibility={{ label: sheet?.title ?? '' }}>
      <Sheet.View style={[styles.content, { paddingBottom: SdsSpacing.x4 + bottomInset }]}>
        <View style={styles.title}>
          <Txt typography="t7" fontWeight="bold" color="neutral">
            {sheet?.title}
          </Txt>
        </View>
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
    paddingHorizontal: SdsSpacing.gutter,
    paddingBottom: SdsSpacing.x2,
  },
}));
