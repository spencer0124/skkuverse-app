import { View } from 'react-native';
import { Button, Chip, Sheet, Txt, createThemedStyles, useSheetBottomInset } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiFilterOptions } from '../board.rules';
import { TAXI_ROUTES, TAXI_ROUTE_LABELS } from '../taxi.constants';
import type { TaxiBoardFilters } from '../taxi.types';

interface Props {
  open: boolean;
  filters: TaxiBoardFilters;
  options: TaxiFilterOptions;
  onChange: (next: Partial<TaxiBoardFilters>) => void;
  onReset: () => void;
  onClose: () => void;
}

const ANY = '';

function Group({ title, value, onValueChange, items }: { title: string; value: string; onValueChange: (value: string) => void; items: { value: string; label: string }[] }) {
  const styles = useStyles();
  return (
    <View style={styles.group}>
      <Txt typography="t5" fontWeight="bold" color="neutral">
        {title}
      </Txt>
      <Chip.RadioRoot value={value} onValueChange={onValueChange} style={styles.chips}>
        <Chip.RadioItem value={ANY}>
          <Chip.Label>전체</Chip.Label>
        </Chip.RadioItem>
        {items.map((item) => (
          <Chip.RadioItem key={item.value} value={item.value}>
            <Chip.Label>{item.label}</Chip.Label>
          </Chip.RadioItem>
        ))}
      </Chip.RadioRoot>
    </View>
  );
}

export function TaxiFilterSheet({ open, filters, options, onChange, onReset, onClose }: Props) {
  const styles = useStyles();
  const bottomInset = useSheetBottomInset();
  return (
    <Sheet open={open} position={{ kind: 'fit' }} backdrop onDismiss={onClose} accessibility={{ label: '택시팟 필터' }}>
      <Sheet.View style={[styles.content, { paddingBottom: SdsSpacing.x6 + bottomInset }]}>
        <Group
          title="방향"
          value={filters.route ?? ANY}
          onValueChange={(value) => onChange({ route: TAXI_ROUTES.find((route) => route === value) ?? null, placeLabel: null })}
          items={TAXI_ROUTES.map((route) => ({ value: route, label: TAXI_ROUTE_LABELS[route] }))}
        />
        <Group
          title="날짜"
          value={filters.dateKey ?? ANY}
          onValueChange={(value) => onChange({ dateKey: value === ANY ? null : value })}
          items={options.dates.map((date) => ({ value: date.key, label: date.label }))}
        />
        <Group
          title="출발 장소"
          value={filters.placeLabel ?? ANY}
          onValueChange={(value) => onChange({ placeLabel: value === ANY ? null : value })}
          items={options.places.map((place) => ({ value: place, label: place }))}
        />
        <View style={styles.actions}>
          <Button tone="neutral" variant="weak" size="large" display="block" onPress={onReset}>
            초기화
          </Button>
          <Button tone="brand" size="large" display="block" onPress={onClose}>
            적용
          </Button>
        </View>
      </Sheet.View>
    </Sheet>
  );
}

const useStyles = createThemedStyles(() => ({
  content: {
    paddingHorizontal: SdsSpacing.x6,
    paddingTop: SdsSpacing.x5,
    gap: SdsSpacing.x5,
  },
  group: {
    gap: SdsSpacing.x2_5,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SdsSpacing.x2,
  },
  actions: {
    gap: SdsSpacing.x2,
  },
}));
