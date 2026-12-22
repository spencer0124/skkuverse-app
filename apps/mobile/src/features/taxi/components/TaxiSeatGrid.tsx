import { View } from 'react-native';
import { TaxiIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { toSeats } from './seats.rules';

interface Props {
  participantCount: number;
  muted: boolean;
}

export function TaxiSeatGrid({ participantCount, muted }: Props) {
  const styles = useStyles();
  const color = useSemanticColors();
  const seats = toSeats(participantCount);
  const filledColor = muted ? color.fg.placeholder : color.fg.brand;
  const emptyColor = muted ? color.fg.neutralFaint : color.fg.disabled;
  return (
    <View style={styles.box} accessible accessibilityLabel={seats.label}>
      <View style={styles.grid} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {seats.filled.map((isFilled, seat) => (
          <TaxiIcon
            key={seat}
            size={SEAT_ICON_SIZE}
            weight={isFilled ? 'fill' : 'regular'}
            color={isFilled ? filledColor : emptyColor}
          />
        ))}
      </View>
    </View>
  );
}

const BOX_SIZE = 72;
const SEAT_ICON_SIZE = SdsSpacing.x7;
const SEAT_GAP = SdsSpacing.x1;

const useStyles = createThemedStyles(({ color }) => ({
  box: {
    width: BOX_SIZE,
    height: BOX_SIZE,
    marginLeft: SdsSpacing.x2,
    borderRadius: SdsRadius.r3,
    backgroundColor: color.bg.neutralWeak,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    width: SEAT_ICON_SIZE * 2 + SEAT_GAP,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SEAT_GAP,
  },
}));
