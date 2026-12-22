import { View } from 'react-native';
import { Button, Chip, Sheet, TextField, Txt, createThemedStyles, useSheetBottomInset } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { useViewTracking } from '@/platform/analytics';
import { TAXI_REPORT_REASONS, TAXI_REPORT_REASON_LABELS } from '../taxi.constants';
import { useTaxiReport, type TaxiReportTarget } from './useTaxiReport';

interface Props {
  target: TaxiReportTarget | null;
  onClose: () => void;
  onDone: (message: string) => void;
}

export function TaxiReportSheet({ target, onClose, onDone }: Props) {
  const styles = useStyles();
  const bottomInset = useSheetBottomInset();
  const report = useTaxiReport(target, (message) => {
    onDone(message);
    onClose();
  });
  useViewTracking('taxi_report', target?.postId ?? null, 'other');

  return (
    <Sheet
      open={target !== null}
      position={{ kind: 'fit' }}
      backdrop
      androidKeyboardInputMode="adjustResize"
      onDismiss={onClose}
      accessibility={{ label: '신고하기' }}
    >
      <Sheet.View style={[styles.content, { paddingBottom: SdsSpacing.x6 + bottomInset }]}>
        <Txt typography="t10" fontWeight="bold" color="neutral">
          {target?.commentId ? '댓글 신고' : '모집 신고'}
        </Txt>
        <Chip.RadioRoot value={report.reason} onValueChange={report.onReason} style={styles.chips}>
          {TAXI_REPORT_REASONS.map((reason) => (
            <Chip.RadioItem key={reason} value={reason}>
              <Chip.Label>{TAXI_REPORT_REASON_LABELS[reason]}</Chip.Label>
            </Chip.RadioItem>
          ))}
        </Chip.RadioRoot>
        <TextField variant="box" label="자세한 내용 (선택)" value={report.note} onChangeText={report.onNote} help="한 줄, 100자까지 입력할 수 있어요" />
        <View style={styles.actions}>
          <Button tone="critical" size="large" display="block" loading={report.sending} onPress={report.onSend}>
            신고하기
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
    gap: SdsSpacing.x4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SdsSpacing.x2,
  },
  actions: {
    marginTop: SdsSpacing.x2,
  },
}));
