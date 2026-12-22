import { StyleSheet, View } from 'react-native';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { Tossface, createThemedStyles } from '@skkuverse/sds';
import { toSeats } from './seats.rules';

interface Props {
  participantCount: number;
  muted: boolean;
}

export function TaxiSeatGrid({ participantCount, muted }: Props) {
  const styles = useStyles();
  const seats = toSeats(participantCount);
  return (
    <View style={styles.box} accessible accessibilityLabel={seats.label}>
      <View style={styles.grid} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {seats.filled.map((isFilled, seat) => {
          const greyed = muted || !isFilled;
          return (
            <View key={seat} style={styles.seat}>
              <View style={greyed ? styles.faded : undefined}>
                <Tossface size={SEAT_EMOJI_SIZE}>🚕</Tossface>
              </View>
              {greyed ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.desaturate]} /> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const BOX_SIZE = 72;
const SEAT_EMOJI_SIZE = SdsSpacing.x6;
const SEAT_SIZE = SdsSpacing.x8;
const SEAT_GAP = SdsSpacing.x0_5;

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
    width: SEAT_SIZE * 2 + SEAT_GAP,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SEAT_GAP,
  },
  seat: {
    width: SEAT_SIZE,
    height: SEAT_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faded: {
    opacity: 0.4,
  },
  // QUIRK(ios): `filter: grayscale` draws only behind the off-by-default SwiftUI filters flag, so a
  // grey layer in saturation blend takes the colour out of the emoji under it on both platforms.
  desaturate: {
    backgroundColor: color.bg.neutralWeak,
    mixBlendMode: 'saturation',
  },
}));
