import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';

const LABEL_WIDTH = 104;

/** WHY: a label and its value, which the accessibility and facilities sections both draw. */
export function InfoRow({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row} accessible accessibilityLabel={value === '' ? label : `${label}, ${value}`}>
      <Txt typography="t5" color="neutralSubtle" style={styles.label}>
        {label}
      </Txt>
      {value !== '' && (
        <Txt typography="t5" fontWeight="medium" style={styles.value}>
          {value}
        </Txt>
      )}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x2_5,
  },
  label: {
    width: LABEL_WIDTH,
  },
  value: {
    flex: 1,
  },
}));
