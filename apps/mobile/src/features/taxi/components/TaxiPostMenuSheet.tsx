import { useRef } from 'react';
import { ListRow, Sheet, createThemedStyles, useSheetBottomInset } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiPostMenuAction } from './post-menu.rules';

const MENU_ITEMS = {
  close: { label: '마감하기', color: 'neutral' },
  reopen: { label: '다시 열기', color: 'neutral' },
  leave: { label: '나가기', color: 'critical' },
  report: { label: '신고하기', color: 'critical' },
  inquire: { label: '문의하기', color: 'neutral' },
  delete: { label: '모집 삭제', color: 'critical' },
} as const satisfies Record<TaxiPostMenuAction, { label: string; color: 'neutral' | 'critical' }>;

interface Props {
  open: boolean;
  actions: readonly TaxiPostMenuAction[];
  onClose: () => void;
  onPick: (action: TaxiPostMenuAction) => void;
}

export function TaxiPostMenuSheet({ open, actions, onClose, onPick }: Props) {
  const styles = useStyles();
  const bottomInset = useSheetBottomInset();
  // A picked action runs once the sheet is gone, so the dialog or sheet it opens is not presented over a closing one.
  const picked = useRef<TaxiPostMenuAction | null>(null);

  const onDismiss = () => {
    const action = picked.current;
    picked.current = null;
    onClose();
    if (action !== null) onPick(action);
  };

  return (
    <Sheet open={open} position={{ kind: 'fit' }} backdrop onDismiss={onDismiss} accessibility={{ label: '더보기' }}>
      <Sheet.View style={[styles.content, { paddingBottom: SdsSpacing.x4 + bottomInset }]}>
        {actions.map((action) => (
          <ListRow
            key={action}
            onPress={() => {
              picked.current = action;
              onClose();
            }}
            accessibilityRole="button"
            accessibilityLabel={MENU_ITEMS[action].label}
            verticalPadding="small"
            contents={<ListRow.Texts layout="1RowTypeA" top={MENU_ITEMS[action].label} topProps={{ color: MENU_ITEMS[action].color }} />}
          />
        ))}
      </Sheet.View>
    </Sheet>
  );
}

const useStyles = createThemedStyles(() => ({
  content: {
    paddingTop: SdsSpacing.x3,
  },
}));
