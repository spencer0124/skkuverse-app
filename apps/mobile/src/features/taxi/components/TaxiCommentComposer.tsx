import { View } from 'react-native';
import { Button, TextField, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { COMMENT_MAX } from '../taxi.constants';
import { clampCodePoints, isCommentValid } from '../taxi.rules';

interface Props {
  value: string;
  busy: boolean;
  onChange: (text: string) => void;
  onSend: () => void;
}

export function TaxiCommentComposer({ value, busy, onChange, onSend }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.input}>
        <TextField
          variant="box"
          focusTone="neutral"
          accessibilityLabel="댓글"
          placeholder="댓글을 입력해 주세요"
          value={value}
          onChangeText={(text) => onChange(clampCodePoints(text, COMMENT_MAX))}
          multiline
        />
      </View>
      <Button tone="brand" size="large" loading={busy} disabled={!isCommentValid(value)} onPress={onSend}>
        등록
      </Button>
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: SdsSpacing.x2,
  },
  input: {
    flex: 1,
  },
}));
