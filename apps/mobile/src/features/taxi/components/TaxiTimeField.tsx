import { ScrollView, View } from 'react-native';
import { Chip, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const MINUTES = [0, 10, 20, 30, 40, 50] as const;

interface Props {
  label: string;
  minute: number;
  onChange: (minute: number) => void;
}

export function TaxiTimeField({ label, minute, onChange }: Props) {
  const styles = useStyles();
  const hour = Math.floor(minute / 60);
  const minuteOfHour = minute % 60;
  return (
    <View style={styles.field}>
      <Txt typography="t5" fontWeight="bold" color="neutral" style={styles.label}>
        {label}
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Chip.RadioRoot value={String(hour)} onValueChange={(value) => onChange(Number(value) * 60 + minuteOfHour)} style={styles.chips}>
          {HOURS.map((h) => (
            <Chip.RadioItem key={h} value={String(h)}>
              <Chip.Label>{`${h}시`}</Chip.Label>
            </Chip.RadioItem>
          ))}
        </Chip.RadioRoot>
      </ScrollView>
      <Chip.RadioRoot value={String(minuteOfHour)} onValueChange={(value) => onChange(hour * 60 + Number(value))} style={styles.chips}>
        {MINUTES.map((m) => (
          <Chip.RadioItem key={m} value={String(m)}>
            <Chip.Label>{`${m}분`}</Chip.Label>
          </Chip.RadioItem>
        ))}
      </Chip.RadioRoot>
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  field: {
    gap: SdsSpacing.x2,
  },
  label: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  chips: {
    flexDirection: 'row',
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.gutter,
  },
}));
