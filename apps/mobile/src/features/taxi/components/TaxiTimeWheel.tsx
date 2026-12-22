import { View, type AccessibilityActionEvent } from 'react-native';
import WheelPicker, { type PickerItem } from '@quidone/react-native-wheel-picker';
import { MS_PER_MINUTE, SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { playSelectionTick } from '@/platform/haptics';
import { TIME_STEP_MS } from '../taxi.constants';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const COLUMN_WIDTH = 72;
const STEP_MINUTES = TIME_STEP_MS / MS_PER_MINUTE;

const pad2 = (n: number) => String(n).padStart(2, '0');
const HOURS: PickerItem<number>[] = Array.from({ length: 24 }, (_, hour) => ({ value: hour, label: pad2(hour) }));
const MINUTES: PickerItem<number>[] = Array.from({ length: 60 / STEP_MINUTES }, (_, i) => ({ value: i * STEP_MINUTES, label: pad2(i * STEP_MINUTES) }));

interface Props {
  minute: number;
  onChange: (minute: number) => void;
  onHoldChange: (held: boolean) => void;
}

// iOS hands a drag to the page once a nested wheel sits at its first or last row, so the page
// stops scrolling while a finger is on the wheel.
// The picker's list is `overflow: 'visible'`, so its rows outside the window still take taps
// until the wheel clips them.
export function TaxiTimeWheel({ minute, onChange, onHoldChange }: Props) {
  const styles = useStyles();
  const hour = Math.floor(minute / 60);
  const minuteOfHour = minute % 60;
  return (
    <View
      style={styles.wheel}
      onTouchStart={() => onHoldChange(true)}
      onTouchEnd={() => onHoldChange(false)}
      onTouchCancel={() => onHoldChange(false)}
    >
      <View style={styles.band} />
      <WheelColumn items={HOURS} value={hour} unit="시" onChange={(next) => onChange(next * 60 + minuteOfHour)} />
      <Txt typography="t9" fontWeight="semibold" color="neutral">
        :
      </Txt>
      <WheelColumn items={MINUTES} value={minuteOfHour} unit="분" onChange={(next) => onChange(hour * 60 + next)} />
    </View>
  );
}

interface ColumnProps {
  items: PickerItem<number>[];
  value: number;
  unit: string;
  onChange: (value: number) => void;
}

function WheelColumn({ items, value, unit, onChange }: ColumnProps) {
  const styles = useStyles();
  const index = items.findIndex((item) => item.value === value);
  const step = (delta: number) => {
    const next = items[index + delta];
    if (next) onChange(next.value);
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityValue={{ text: `${value}${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event: AccessibilityActionEvent) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <WheelPicker
        data={items}
        value={value}
        itemHeight={ITEM_HEIGHT}
        visibleItemCount={VISIBLE_ITEMS}
        width={COLUMN_WIDTH}
        renderOverlay={null}
        onValueChanging={playSelectionTick}
        onValueChanged={({ item }) => onChange(item.value)}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <Txt typography="t9" fontWeight="semibold" color="neutral">
              {item.label}
            </Txt>
          </View>
        )}
      />
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  wheel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SdsSpacing.gutter,
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2),
    height: ITEM_HEIGHT,
    borderRadius: SdsRadius.r3,
    backgroundColor: color.bg.neutralMuted,
  },
  item: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
